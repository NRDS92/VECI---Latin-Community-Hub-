import mongoose, { Types, type ClientSession } from "mongoose";
import { User } from "../users/user.model";
import { Business, type BusinessDocument } from "../business/business.model";
import { MODERATION_STATUS } from "../../shared/constants/moderation";
import { Publication } from "../../shared/public-content/publication/publication.model";
import { PUBLIC_CONTENT_TYPES } from "../../shared/public-content/constants/public-content.types";
import { PUBLICATION_STATUS } from "../../shared/public-content/publication/publication-status";
import { AppError } from "../../shared/errors/AppError";

export function offerId(value: string) {
  if (!/^[a-f\d]{24}$/i.test(value)) throw new AppError("Invalid resource ID", 400, "INVALID_ID");
  return new Types.ObjectId(value);
}

export const offerUnavailable = () => new AppError("Resource not found", 404, "BUSINESS_OFFER_NOT_FOUND");
export const staleOffer = () => new AppError("Revision is stale", 412, "BUSINESS_OFFER_STALE_REVISION");
export const offerDisabled = () => new AppError("Capability is disabled", 403, "BUSINESS_OFFER_DISABLED");
export function requireOfferCapability(capability: "management" | "public") {
  if (!offerCapabilityEnabled(capability)) throw offerDisabled();
}

export function offerCapabilityEnabled(capability: "management" | "public") {
  return process.env[capability === "management" ? "BUSINESS_OFFERS_MANAGEMENT_ENABLED" : "BUSINESS_OFFERS_PUBLIC_ENABLED"] === "true";
}

export function draftGrantMatches(actorId: string, businessId: string) {
  const { BUSINESS_OFFER_DRAFT_ACCEPTANCE_ENABLED: enabled, BUSINESS_OFFER_DRAFT_ACCEPTANCE_GRANT: grant } = process.env;
  if (enabled !== "true" || !grant) return false;
  const match = /^([a-f\d]{24}):([a-f\d]{24}):(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)$/.exec(grant);
  if (!match || match[1] !== actorId || match[2] !== businessId) return false;
  const expires = new Date(match[3]);
  return expires.getTime() > Date.now() && expires.toISOString() === match[3];
}

export function canEditOffers(business: BusinessDocument) {
  return eligible(business) && business.status === "active" && business.moderation.status !== MODERATION_STATUS.REJECTED;
}

export async function canPublishOffers(business: BusinessDocument) {
  return offerCapabilityEnabled("management") && offerCapabilityEnabled("public") &&
    eligible(business) && activeApproved(business) && !!await Publication.exists(publicationFilter(business._id));
}

function eligible(business: BusinessDocument) {
  return business.category === "food" && ["restaurant", "bar", "cafe"].some(value => value === business.subCategory);
}

function activeApproved(business: BusinessDocument) {
  return business.status === "active" && business.moderation.status === MODERATION_STATUS.APPROVED;
}

const publicationFilter = (businessId: Types.ObjectId) => ({
  entityType: PUBLIC_CONTENT_TYPES.BUSINESS, entityId: businessId.toHexString(), status: PUBLICATION_STATUS.PUBLISHED,
});

export async function withVisibleOfferBusiness<T>(
  businessId: Types.ObjectId,
  read: (business: BusinessDocument, session: ClientSession) => Promise<T>,
) {
  requireOfferCapability("public");
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => {
      const business = await Business.findById(businessId).session(session);
      if (!business || !eligible(business) || !activeApproved(business) ||
          !await Publication.exists(publicationFilter(businessId)).session(session)) throw offerUnavailable();
      return read(business, session);
    }, { readConcern: { level: "snapshot" }, timeoutMS: 5000 });
  } finally {
    await session.endSession();
  }
}

export async function ownerBusiness(businessId: Types.ObjectId, ownerId: string) {
  const business = await Business.findOne({ _id: businessId, owner: offerId(ownerId) });
  if (!business) throw offerUnavailable();
  return business;
}

export async function lockOfferBusiness(
  businessId: Types.ObjectId, actorId: string, session: ClientSession,
  mode: "save-draft" | "edit" | "publish" | "safety" | "admin",
) {
  // Write the parent inside the same transaction. Concurrent delete, transfer, category and status updates
  // conflict with this lock even when they originate from the unchanged Business handlers.
  const result = await Business.findOneAndUpdate(
    { _id: businessId, ...(mode === "admin" ? {} : { owner: offerId(actorId) }) },
    { $inc: { __v: 1 } }, { session, timestamps: false, returnDocument: "after" },
  );
  if (!result) throw offerUnavailable();
  if (mode === "admin" && !await User.exists({ _id: offerId(actorId), role: "admin" }).session(session)) {
    throw new AppError("Administrator permission required", 403, "FORBIDDEN");
  }
  if (mode === "save-draft" || mode === "edit" || mode === "publish") {
    if (mode !== "save-draft" || !draftGrantMatches(actorId, businessId.toHexString())) requireOfferCapability("management");
    if (!canEditOffers(result)) {
      throw new AppError("Business is ineligible", 403, "BUSINESS_OFFER_INELIGIBLE");
    }
  }
  if (mode === "publish") {
    requireOfferCapability("public");
    if (!activeApproved(result)) throw new AppError("Business is ineligible", 403, "BUSINESS_OFFER_INELIGIBLE");
    // Take a real write lock, then restore the old version within this transaction.
    // The existing public detail envelope serializes Publication.__v.
    const publication = await Publication.findOneAndUpdate(publicationFilter(businessId), { $inc: { __v: 1 } },
      { session, timestamps: false, returnDocument: "before" });
    if (!publication) throw new AppError("Business is not published", 403, "BUSINESS_OFFER_INELIGIBLE");
    const previousVersion: unknown = publication.get("__v");
    await Publication.updateOne({ _id: publication._id }, typeof previousVersion === "number"
      ? { $set: { __v: previousVersion } }
      : { $unset: { __v: 1 } }, { session, timestamps: false });
  }
  return result;
}

/** Fail closed even if requested via configuration until a private provider is accepted and wired. */
export function requireMenuAssetProvider(): never {
  if (process.env.BUSINESS_MENU_ASSETS_ENABLED !== "true") {
    throw new AppError("Menu assets are disabled", 403, "BUSINESS_MENU_ASSETS_DISABLED");
  }
  throw new AppError("Menu asset provider is unavailable", 503, "BUSINESS_MENU_ASSET_PROVIDER_UNAVAILABLE");
}