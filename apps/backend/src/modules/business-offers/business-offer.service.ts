import mongoose, { Types, type ClientSession } from "mongoose";
import { createHash } from "node:crypto";
import {
  ADMIN_PROMOTION_PAGE_SIZE, BusinessMenuDraftSchema, BusinessPromotionDraftSchema, OwnerBusinessMenuSchema, OwnerBusinessPromotionSchema,
  PublicBusinessMenuSchema, PublicBusinessPromotionSchema, PublishableBusinessMenuSchema,
  PublishableBusinessPromotionSchema, businessOfferLimits, type BusinessOfferTransition, type PublishedBusinessPromotion,
} from "@ndrs92/contracts";
import { AppError } from "../../shared/errors/AppError";
import { withAccountTransaction } from "../users/active-account-lock";
import { Business, type BusinessDocument } from "../business/business.model";
import {
  BusinessMenu, BusinessOfferModeration, BusinessOfferReport, BusinessPromotion,
  type OfferDraft, type OfferKind, type OfferRecord,
} from "./business-offer.model";
import {
  canEditOffers, canPublishOffers, draftGrantMatches, lockOfferBusiness, offerCapabilityEnabled, offerDisabled,
  offerId, offerUnavailable, ownerBusiness, requireMenuAssetProvider, staleOffer,
  withVisibleOfferBusiness,
} from "./business-offer-policy";
import { businessPromotionZone, outsideOpeningHours, promotionAvailability } from "./promotion-clock";

const retentionMs = 30 * 24 * 60 * 60 * 1000;
const modelFor = (kind: OfferKind) => kind === "menu" ? BusinessMenu : BusinessPromotion;
const scope = (kind: OfferKind, businessId: Types.ObjectId, resourceId?: string) =>
  kind === "menu" ? { businessId } : { businessId, _id: offerId(resourceId ?? "") };
const invalidTransition = () => new AppError("Invalid resource transition", 409, "BUSINESS_OFFER_INVALID_TRANSITION");
const tooLarge = () => new AppError("Resource limit exceeded", 409, "BUSINESS_OFFER_LIMIT");
const isRetained = (record: OfferRecord, now: Date) => !record.removedUntil || record.removedUntil > now;
const published = (record: OfferRecord, now: Date) =>
  record.state === "published" && record.published && !record.hidden && isRetained(record, now) ? record.published : undefined;

export type OfferIdentity = { businessId: string; kind: OfferKind; resourceId?: string };

export function parseOfferDraft(kind: OfferKind, input: unknown): OfferDraft {
  if (kind === "menu") {
    const menu = BusinessMenuDraftSchema.safeParse(input);
    if (menu.success) return menu.data;
    const exceeded = menu.error.issues.some(issue => issue.message === "Too many menu items" ||
      (issue.code === "too_big" && issue.origin === "array"));
    if (exceeded) throw tooLarge();
    throw menu.error;
  }
  const parsed = BusinessPromotionDraftSchema.safeParse(input);
  if (!parsed.success) {
    if (parsed.error.issues.some(issue => issue.path[0] === "schedule")) {
      throw new AppError("Invalid Happy Hour schedule", 400, "BUSINESS_PROMOTION_INVALID_SCHEDULE");
    }
    throw parsed.error;
  }
  return parsed.data;
}
function hasAssets(content: OfferDraft) {
  return "sections" in content && (
    content.attachments.some(attachment => attachment.kind !== "external") ||
    content.sections.some(section => section.items.some(item => item.image))
  );
}

export function enforceMenuBytes(record: object) {
  if (mongoose.mongo.BSON.calculateObjectSize(record) > businessOfferLimits.menuBytes) throw tooLarge();
}

function ownerProjection(kind: OfferKind, record: OfferRecord, business: BusinessDocument) {
  const values = {
    businessId: record.businessId.toString(), revision: record.revision, state: record.state, hidden: record.hidden,
    draft: record.draft, removedUntil: record.removedUntil?.toISOString(), publishedAt: record.published?.at.toISOString(),
  };
  if (kind === "menu") return OwnerBusinessMenuSchema.parse(values);
  const draft = BusinessPromotionDraftSchema.parse(record.draft);
  const timeZone = businessPromotionZone(business.location.country);
  const warnings = draft.schedule && timeZone && outsideOpeningHours({ ...draft.schedule, timeZone }, business.profile.openingHours)
    ? ["OUTSIDE_OPENING_HOURS"] : [];
  return OwnerBusinessPromotionSchema.parse({ ...values, id: record._id.toString(), warnings });
}

export async function readOwnerOffer(identity: OfferIdentity, actorId: string) {
  const business = await ownerBusiness(offerId(identity.businessId), actorId);
  const record = await modelFor(identity.kind).findOne(scope(identity.kind, business._id, identity.resourceId)).lean();
  if (!record || !isRetained(record, new Date())) throw offerUnavailable();
  return ownerProjection(identity.kind, record, business);
}

export async function listOwnerPromotions(businessId: string, actorId: string, cursor?: string) {
  const business = await ownerBusiness(offerId(businessId), actorId);
  const limit = 20;
  const records = await BusinessPromotion.find({
    businessId: business._id, $or: [{ removedUntil: { $exists: false } }, { removedUntil: { $gt: new Date() } }],
    ...(cursor ? { _id: { $gt: offerId(cursor) } } : {}),
  }).sort({ _id: 1 }).limit(limit + 1).lean();
  return { items: records.slice(0, limit).map(record => ownerProjection("promotion", record, business)),
    nextCursor: records.length > limit ? records[limit - 1]._id.toHexString() : undefined };
}

export async function readOwnerOfferCapabilities(identity: OfferIdentity, actorId: string) {
  const business = await ownerBusiness(offerId(identity.businessId), actorId);
  const record = identity.kind === "menu" || identity.resourceId
    ? await modelFor(identity.kind).findOne(scope(identity.kind, business._id, identity.resourceId)).lean()
    : null;
  const retained = record && isRetained(record, new Date()) ? record : null;
  const state = retained?.state;
  const canEdit = canEditOffers(business) && state !== "removed";
  return {
    businessId: business.id as string,
    draftManagement: canEdit && (offerCapabilityEnabled("management") ||
      (draftGrantMatches(actorId, business.id) && (!retained || isPrivateDraft(retained)))),
    publication: !!retained && !retained.hidden && state !== "removed" && await canPublishOffers(business),
    assetManagement: false,
    safety: {
      pause: identity.kind === "promotion" && state === "published",
      withdraw: state === "published" || state === "paused",
      delete: !!retained && state !== "removed",
    },
    publishedRevision: retained?.published?.revision ?? null,
  };
}

function isPrivateDraft(record: OfferRecord) {
  return record.state === "draft" && !record.published;
}

export async function saveOfferDraft(
  identity: OfferIdentity, actorId: string, input: unknown, revision: number | null, requestKey?: string,
) {
  const scoped = !offerCapabilityEnabled("management");
  const audit = (outcome: "allowed" | "denied") => {
    if (scoped) console.info(JSON.stringify({
      event: "business_offer_draft_acceptance", outcome, actorId,
      businessId: /^[a-f\d]{24}$/i.test(identity.businessId) ? identity.businessId : undefined,
      kind: identity.kind, operation: revision === null ? "create" : "update",
    }));
  };
  try {
    if (scoped && !draftGrantMatches(actorId, identity.businessId.toLowerCase())) throw offerDisabled();
    const result = await persistOfferDraft(identity, actorId, input, revision, requestKey, scoped);
    audit("allowed");
    return result;
  } catch (error) {
    audit("denied");
    throw error;
  }
}

async function persistOfferDraft(
  identity: OfferIdentity, actorId: string, input: unknown, revision: number | null, requestKey: string | undefined, scoped: boolean,
) {
  const { kind } = identity;
  const draft = parseOfferDraft(kind, input);
  // Until the private provider and scanner have independent acceptance, no asset reference is attachable.
  if (hasAssets(draft)) requireMenuAssetProvider();
  const digest = requestKey && createHash("sha256").update(JSON.stringify(draft)).digest("hex");
  const target = modelFor(kind);
  return withAccountTransaction(actorId, async session => {
    const business = await lockOfferBusiness(offerId(identity.businessId), actorId, session, scoped ? "save-draft" : "edit");
    if (scoped && !draftGrantMatches(actorId, business.id)) throw offerDisabled();
    const now = new Date();
    const isPromotionCreate = kind === "promotion" && !identity.resourceId;
    if (isPromotionCreate) {
      const previous = await BusinessPromotion.findOne({ businessId: business._id, requestKey }).session(session).lean();
      if (previous && isRetained(previous, now)) {
        if (scoped && !isPrivateDraft(previous)) throw offerDisabled();
        if (previous.createdBy?.toString() !== actorId || previous.requestDigest !== digest) {
          throw new AppError("Idempotency key already used", 409, "BUSINESS_PROMOTION_IDEMPOTENCY_CONFLICT");
        }
        return ownerProjection(kind, previous, business);
      }
      if (previous) await BusinessPromotion.deleteOne({ _id: previous._id, removedUntil: { $lte: now } }, { session });
      const count = await BusinessPromotion.countDocuments({ businessId: business._id,
        $or: [{ removedUntil: { $exists: false } }, { removedUntil: { $gt: now } }],
      }).session(session);
      if (count >= businessOfferLimits.promotions) throw tooLarge();
    }
    const filter = isPromotionCreate ? undefined : scope(kind, business._id, identity.resourceId);
    let current = filter ? await target.findOne(filter).session(session).lean() : null;
    if (current && !isRetained(current, now) && kind === "menu" && revision === null) {
      await target.deleteOne({ _id: current._id, removedUntil: { $lte: now } }, { session });
      current = null;
    }
    if (scoped && current && !isPrivateDraft(current)) throw offerDisabled();
    if (!current) {
      if (revision !== null) throw staleOffer();
      const record = {
        _id: new Types.ObjectId(), businessId: business._id, revision: 1, draft,
        state: "draft", hidden: false, createdBy: offerId(actorId), updatedBy: offerId(actorId),
        createdAt: now, updatedAt: now, ...(requestKey ? { requestKey, requestDigest: digest } : {}),
      };
      if (kind === "menu") enforceMenuBytes(record);
      try {
        const [created] = await target.create([record], { session });
        return ownerProjection(kind, created.toObject(), business);
      } catch (error) {
        if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) throw staleOffer();
        throw error;
      }
    }
    if (current.revision !== revision) throw staleOffer();
    if (current.state === "removed") throw invalidTransition();
    if (kind === "menu") enforceMenuBytes({ ...current, draft });
    const updated = await target.findOneAndUpdate({ ...filter, revision },
      { $set: { draft, updatedBy: offerId(actorId) }, $inc: { revision: 1 } }, { session, returnDocument: "after" }).lean();
    if (!updated) throw staleOffer();
    return ownerProjection(kind, updated, business);
  });
}

function publishedContent(kind: OfferKind, current: OfferRecord, business: BusinessDocument) {
  if (kind === "menu") {
    const menu = PublishableBusinessMenuSchema.parse(current.draft);
    if (hasAssets(menu)) requireMenuAssetProvider();
    return menu;
  }
  const timeZone = businessPromotionZone(business.location.country);
  const draft = BusinessPromotionDraftSchema.parse(current.draft);
  if (!timeZone) throw new AppError("Business timezone is unavailable", 409, "BUSINESS_PROMOTION_TIMEZONE_UNKNOWN");
  const content = PublishableBusinessPromotionSchema.safeParse({ ...draft, schedule: { ...draft.schedule, timeZone } });
  if (!content.success) throw new AppError("Invalid Happy Hour schedule or title", 400, "BUSINESS_PROMOTION_INVALID_SCHEDULE");
  return content.data;
}

export async function transitionOffer(
  identity: OfferIdentity, actorId: string, revision: number, action: BusinessOfferTransition, reason?: string,
) {
  const { kind } = identity;
  const target = modelFor(kind);
  const admin = action === "hide" || action === "restore";
  const mode = admin ? "admin" : action === "publish" || action === "resume" ? "publish"
    : action === "recover" ? "edit" : "safety";
  return withAccountTransaction(actorId, async session => {
    const business = await lockOfferBusiness(offerId(identity.businessId), actorId, session, mode);
    const filter = scope(kind, business._id, identity.resourceId);
    const current = await target.findOne(filter).session(session).lean();
    const now = new Date();
    if (!current || !isRetained(current, now)) throw offerUnavailable();
    if (current.revision !== revision) throw staleOffer();
    const set: Partial<OfferRecord> = { updatedBy: offerId(actorId) };
    const unset: Partial<Record<keyof OfferRecord, 1>> = {};
    if (admin) {
      if (!reason || current.hidden === (action === "hide")) throw invalidTransition();
      set.hidden = action === "hide";
      // Restoration never publishes an old snapshot implicitly.
      if (action === "restore" && current.state !== "removed") {
        set.state = "draft";
        unset.published = 1;
      }
      await BusinessOfferModeration.create([{
        businessId: business._id, resourceId: current._id, kind, action, actorId: offerId(actorId),
        reason, revision: revision + 1,
      }], { session });
    } else {
      switch (action) {
        case "publish":
          if (current.hidden || current.state === "removed") throw invalidTransition();
          set.published = { content: publishedContent(kind, current, business), at: now, revision: revision + 1 };
          set.state = "published";
          break;
        case "pause":
          if (kind !== "promotion" || current.state !== "published") throw invalidTransition();
          set.state = "paused";
          break;
        case "resume":
          if (kind !== "promotion" || current.state !== "paused" || !current.published || current.hidden) throw invalidTransition();
          if ((current.published.content as PublishedBusinessPromotion).schedule.timeZone !== businessPromotionZone(business.location.country)) {
            throw new AppError("Business timezone changed", 409, "BUSINESS_PROMOTION_TIMEZONE_UNKNOWN");
          }
          set.state = "published";
          break;
        case "withdraw":
          if (current.state !== "published" && current.state !== "paused") throw invalidTransition();
          set.state = "withdrawn";
          unset.published = 1;
          break;
        case "remove":
          if (current.state === "removed") throw invalidTransition();
          set.state = "removed";
          set.removedUntil = new Date(now.getTime() + retentionMs);
          unset.published = 1;
          break;
        case "recover":
          if (current.state !== "removed") throw invalidTransition();
          set.state = "draft";
          unset.removedUntil = 1;
          break;
        default: throw invalidTransition();
      }
    }
    if (kind === "menu") enforceMenuBytes({ ...current, ...set });
    const updated = await target.findOneAndUpdate({ ...filter, revision },
      { $set: set, $unset: unset, $inc: { revision: 1 } }, { session, returnDocument: "after" }).lean();
    if (!updated) throw staleOffer();
    return ownerProjection(kind, updated, business);
  });
}

export async function readPublicMenu(id: string, now = new Date()) {
  return withVisibleOfferBusiness(offerId(id), async (business, session) => {
    const record = await BusinessMenu.findOne({ businessId: business._id }).session(session).lean();
    const snapshot = record && published(record, now);
    if (!snapshot) throw offerUnavailable();
    const content = PublishableBusinessMenuSchema.parse(snapshot.content);
    if (hasAssets(content)) throw offerUnavailable();
    return PublicBusinessMenuSchema.parse({ businessId: business._id.toHexString(), publishedAt: snapshot.at.toISOString(),
      revision: snapshot.revision, ...content });
  });
}

export async function readPublicPromotions(id: string, now = new Date()) {
  return withVisibleOfferBusiness(offerId(id), async (business, session) => {
    const zone = businessPromotionZone(business.location.country);
    if (!zone) return [];
    const records = await BusinessPromotion.find({ businessId: business._id, state: "published", hidden: false })
      .sort({ _id: 1 }).limit(businessOfferLimits.promotions).session(session).lean();
    return records.flatMap(record => {
      const snapshot = published(record, now);
      if (!snapshot) return [];
      const content = PublishableBusinessPromotionSchema.parse(snapshot.content);
      if (content.schedule.timeZone !== zone) return [];
      const availability = promotionAvailability(content.schedule, now);
      return availability ? [PublicBusinessPromotionSchema.parse({ ...content, id: record._id.toHexString(),
        businessId: business._id.toHexString(), revision: snapshot.revision, publishedAt: snapshot.at.toISOString(), availability,
      })] : [];
    }).sort((a, b) => a.availability.startsAt.localeCompare(b.availability.startsAt));
  });
}

export async function reportOffer(identity: OfferIdentity, actorId: string, reason: string) {
  const { kind, resourceId } = identity;
  const filter = await withVisibleOfferBusiness(offerId(identity.businessId), async (business, session) => {
    const record = await modelFor(kind).findOne(scope(kind, business._id, resourceId)).session(session).lean();
    const now = new Date();
    const snapshot = record && published(record, now);
    if (!record || !snapshot) throw offerUnavailable();
    if (kind === "menu" && hasAssets(PublishableBusinessMenuSchema.parse(snapshot.content))) throw offerUnavailable();
    if (kind === "promotion") {
      const content = PublishableBusinessPromotionSchema.parse(snapshot.content);
      if (content.schedule.timeZone !== businessPromotionZone(business.location.country) ||
          !promotionAvailability(content.schedule, now)) throw offerUnavailable();
    }
    return { businessId: business._id, resourceId: record._id, reporterId: offerId(actorId) };
  });
  return withAccountTransaction(actorId, async session => {
    const result = await BusinessOfferReport.findOneAndUpdate(filter, { $setOnInsert: { ...filter, kind, reason } },
      { session, upsert: true, returnDocument: "after" });
    return { id: result._id.toHexString() };
  });
}


export async function inspectOfferModeration(identity: OfferIdentity) {
  const businessId = offerId(identity.businessId);
  const record = await modelFor(identity.kind).findOne(scope(identity.kind, businessId, identity.resourceId)).lean();
  if (!record || !isRetained(record, new Date())) throw offerUnavailable();
  const filter = { businessId, resourceId: record._id, kind: identity.kind };
  const [history, reports] = await Promise.all([
    BusinessOfferModeration.find(filter).sort({ revision: -1 }).limit(50).lean(),
    BusinessOfferReport.find(filter).sort({ _id: -1 }).limit(50).lean(),
  ]);
  return { id: record._id.toHexString(), businessId: businessId.toHexString(), state: record.state,
    revision: record.revision, hidden: record.hidden,
    history: history.map(item => ({ action: item.action, reason: item.reason, actorId: item.actorId?.toHexString(),
      at: item.createdAt.toISOString(), revision: item.revision })),
    reports: reports.map(item => ({ id: item._id.toHexString(), reason: item.reason, at: item.createdAt.toISOString() })),
  };
}

// A hard-deleted parent cannot be recovered through a child resource.
export async function withdrawOffersForDeletedBusiness(businessId: Types.ObjectId, session: ClientSession) {
  const update = { $set: { state: "removed", removedUntil: new Date(Date.now() + retentionMs) },
    $unset: { published: 1 }, $inc: { revision: 1 } };
  const filter = { businessId, state: { $ne: "removed" } };
  await BusinessMenu.updateMany(filter, update, { session });
  await BusinessPromotion.updateMany(filter, update, { session });
}
 0
export async function listAdminPromotions(id: string, cursor?: string) {
  const businessId = offerId(id);
  const after = cursor === undefined ? undefined : offerId(cursor);
  if (!await Business.exists({ _id: businessId })) throw offerUnavailable();
  const records = await BusinessPromotion.find({
    businessId, ...(after ? { _id: { $gt: after } } : {}),
    $or: [{ removedUntil: { $exists: false } }, { removedUntil: { $gt: new Date() } }],
  }).sort({ _id: 1 }).limit(ADMIN_PROMOTION_PAGE_SIZE + 1)
    .select("draft.title published.content.title published.at state hidden revision createdAt updatedAt removedUntil").lean();
  const page = records.slice(0, ADMIN_PROMOTION_PAGE_SIZE);
  const reports = page.length ? await BusinessOfferReport.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { businessId, kind: "promotion", resourceId: { $in: page.map(record => record._id) } } },
    { $group: { _id: "$resourceId", count: { $sum: 1 } } },
  ]) : [];
  const counts = new Map(reports.map(report => [report._id.toHexString(), report.count]));
  return {
    items: page.map(record => {
      const published = record.published?.content;
      const title = published && "title" in published ? published.title : "title" in record.draft ? record.draft.title : "";
      return {
        id: record._id.toHexString(), title, state: record.state, hidden: record.hidden, revision: record.revision,
        reportCount: counts.get(record._id.toHexString()) ?? 0,
        createdAt: record.createdAt.toISOString(), updatedAt: record.updatedAt.toISOString(),
        publishedAt: record.published?.at.toISOString(), removedUntil: record.removedUntil?.toISOString(),
      };
    }),
    nextCursor: records.length > page.length ? page.at(-1)?._id.toHexString() : undefined,
  };
}