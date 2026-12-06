import mongoose from "mongoose";
import {
  Community,
  CommunityMembership,
  CommunityNotification,
  type ICommunity,
  type ICommunityMembership,
} from "./community.models";
import { type ParsedCreateCommunityFoundationRequest, type UpdateCommunityRequest, CommunityMembershipSchema, CreateCommunityRequestSchema, UpdateCommunityRequestSchema, OwnerCommunitySchema, PublicCommunitySchema, MyCommunitySchema, ManagedCommunityMemberSchema } from "@ndrs92/contracts";
import { lockActiveAccount, tryLockActiveAccount, withAccountTransaction } from "../users/active-account-lock";
import { AppError } from "../../shared/errors/AppError";
import { reserveResourceQuota } from "../entitlements/entitlements.service";
import { MODERATION_STATUS } from "../../shared/constants/moderation";
import { generateUniqueSlug } from "../../shared/slug/slug.service";
import { toOwnerCommunity, toPublicCommunity } from "./community.mapper";
import { PUBLIC_CONTENT_TYPES } from "../../shared/public-content/constants/public-content.types";
import { PUBLICATION_STATUS } from "../../shared/public-content/publication/publication-status";
import { Publication } from "../../shared/public-content/publication/publication.model";
import { createPublication, notifyPublicationPublished, publish, unpublish } from "../../shared/public-content/publication/publication.service";

const objectId = (id: string, label = "community") => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new AppError(`Invalid ${label} ID`, 400, "INVALID_ID");
  return new mongoose.Types.ObjectId(id);
};

const findCommunity = async (id: string, session?: mongoose.ClientSession) => {
  const community = await Community.findById(objectId(id)).session(session ?? null);
  if (!community) throw new AppError("Community not found", 404, "NOT_FOUND");
  return community;
};

const requireActiveCommunity = async (id: string, session?: mongoose.ClientSession) => {
  const query = Community.findOne({
    _id: objectId(id), status: "active", "moderation.status": MODERATION_STATUS.APPROVED,
  });
  const community = await (session ? query.session(session) : query);
  if (!community) throw new AppError("Community not found", 404, "NOT_FOUND");
  return community;
};

export const requireMembership = async (communityId: string, userId: string, session?: mongoose.ClientSession) => {
  const community = await requireActiveCommunity(communityId, session);
  if (session) await lockMembershipCommunity(community, session);
  const query = CommunityMembership.findOne({
    communityId: community._id, userId: objectId(userId, "user"), status: "active",
  });
  const membership = await (session ? query.session(session) : query);
  if (!membership) throw new AppError("Active Community membership required", 403, "MEMBERSHIP_REQUIRED");
  return membership;
};

export const requireManager = async (communityId: string, userId: string, ownerOnly = false, session?: mongoose.ClientSession) => {
  const community = await findCommunity(communityId, session);
  if (!community.owner || community.lifecycleState === "closed" || community.status !== "active") throw new AppError("Community is unavailable", 403, "COMMUNITY_UNAVAILABLE");
  const query = CommunityMembership.findOne({ communityId: community._id, userId: objectId(userId, "user"), status: "active" });
  const membership = await (session ? query.session(session) : query);
  if (!membership || (ownerOnly ? membership.role !== "owner" : !["owner", "admin"].includes(membership.role))) {
    throw new AppError("Community management permission required", 403, "FORBIDDEN");
  }
  return { community, membership };
};

// Membership mutations must write the Community even when the count is unchanged.
// This makes policy edits, platform moderation and other membership writers conflict and retry.
const lockMembershipCommunity = async (community: ICommunity, session: mongoose.ClientSession) => {
  const result = await Community.updateOne({
    _id: community._id,
    status: community.status,
    "moderation.status": MODERATION_STATUS.APPROVED,
    membershipPolicy: community.membershipPolicy,
  }, { $inc: { __v: 1 } }, { session, timestamps: false });
  if (!result.matchedCount) throw new AppError("Community changed concurrently; retry", 409, "MEMBERSHIP_CONFLICT");
};

export const requireManagerForWrite = async (communityId: string, userId: string, session: mongoose.ClientSession) => {
  const { community, membership } = await requireManager(communityId, userId, false, session);
  // Pending profile edits are supported. Serialize them with lifecycle changes regardless of moderation status.
  const lockedCommunity = await Community.findOneAndUpdate(
    { _id: community._id }, { $inc: { __v: 1 } }, { session, timestamps: false, returnDocument: "after" },
  );
  if (!lockedCommunity) throw new AppError("Community not found", 404, "NOT_FOUND");
  const actor = await CommunityMembership.updateOne(
    { _id: membership._id, status: "active", role: membership.role },
    { $inc: { __v: 1 } }, { session, timestamps: false },
  );
  if (!actor.matchedCount) throw new AppError("Community management permission required", 403, "FORBIDDEN");
  return lockedCommunity;
};

export const createCommunityRecord = async (data: ParsedCreateCommunityFoundationRequest, ownerId: string, verifiedAnchor?: ICommunity["verifiedAnchor"]) => {
  const owner = objectId(ownerId, "user");
  const slug = await generateUniqueSlug({ model: Community, value: data.name });
  const session = await mongoose.startSession();
  let result: ICommunity | undefined;
  try {
    await session.withTransaction(async () => {
      await reserveResourceQuota(session, ownerId, "community");
      const [community] = await Community.create([{
        ...data, verifiedAnchor, slug, owner, memberCount: 1, status: "active", moderation: { status: MODERATION_STATUS.PENDING },
      }], { session });
      await CommunityMembership.create([{
        communityId: community._id, userId: owner, role: "owner", status: "active", joinedAt: new Date(),
      }], { session });
      result = community;
    });
  } finally {
    await session.endSession();
  }
  if (!result) throw new AppError("Community creation failed", 500, "CREATE_FAILED");
  return result;
};

export const createCommunity = async (input: unknown, ownerId: string) =>
  OwnerCommunitySchema.parse(toOwnerCommunity(await createCommunityRecord(CreateCommunityRequestSchema.parse(input), ownerId)));

export const getMyCommunities = async (userId: string) => {
  const user = objectId(userId, "user");
  const memberships = await CommunityMembership.find({ userId: user, status: { $in: ["active", "pending"] } }).sort({ updatedAt: -1 });
  if (!memberships.length) return [];
  const communities = await Community.find({ _id: { $in: memberships.map(({ communityId }) => communityId) }, owner: { $ne: null }, lifecycleState: { $nin: ["ownerless", "closed"] } }).sort({ updatedAt: -1 });
  const membershipByCommunity = new Map(memberships.map((membership) => [String(membership.communityId), membership]));
  return communities.map((community) => {
    const membership = membershipByCommunity.get(String(community._id))!;
    return MyCommunitySchema.parse({
      ...toPublicCommunity(community),
      membershipRole: membership.role,
      membershipStatus: membership.status,
    });
  });
};

export const getOwnerCommunity = async (communityId: string, userId: string) => {
  const { community } = await requireManager(communityId, userId);
  return OwnerCommunitySchema.parse(toOwnerCommunity(community));
};

export const applyCommunityProfileUpdate = (community: ICommunity, data: UpdateCommunityRequest) => {
  const { images, contact, ...scalars } = data;
  if ((scalars.cityId !== undefined && scalars.cityId !== community.cityId)
    || (scalars.country !== undefined && scalars.country !== community.country)) {
    community.verifiedAnchor = undefined;
  }
  Object.assign(community, scalars);
  if (images) community.images = { ...community.images, ...images, gallery: images.gallery ?? community.images.gallery };
  if (contact) community.contact = { ...community.contact, ...contact };
};

export const updateCommunity = async (communityId: string, userId: string, input: unknown) => {
  const data = UpdateCommunityRequestSchema.parse(input);
  return withAccountTransaction(userId, async (session) => {
    const community = await requireManagerForWrite(communityId, userId, session);
    applyCommunityProfileUpdate(community, data);
    await community.save({ session });
    return OwnerCommunitySchema.parse(toOwnerCommunity(community));
  });
};

export const publicCommunityCriteria = { status: "active", "moderation.status": MODERATION_STATUS.APPROVED } as const;
export const publishedCommunityCriteria = {
  entityType: PUBLIC_CONTENT_TYPES.COMMUNITY,
  status: PUBLICATION_STATUS.PUBLISHED,
} as const;

export const findPublicCommunity = async (slug: string) => {
  const publication = await Publication.findOne({ slug, ...publishedCommunityCriteria });
  const community = publication
    ? await Community.findOne({ _id: publication.entityId, ...publicCommunityCriteria })
    : null;
  if (!community || !publication) throw new AppError("Community not found", 404, "NOT_FOUND");
  return { community, slug: publication.slug };
};

export const getPublicCommunity = async (slug: string) => {
  const published = await findPublicCommunity(slug);
  return PublicCommunitySchema.parse({ ...toPublicCommunity(published.community), slug: published.slug });
};

export const discoverCommunities = async ({ cityId, interest, cursor, limit = 20 }: { cityId?: string; interest?: string; cursor?: string; limit?: number }) => {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
  const publications = await Publication.find(publishedCommunityCriteria)
    .select("entityId slug").lean();
  const publicationByCommunity = new Map(publications.map(({ entityId, slug }) => [entityId, slug]));
  if (!publications.length) return { items: [], nextCursor: undefined };
  const publishedEntityIds = publications.map(({ entityId }) => entityId);
  const query: Record<string, unknown> = { _id: { $in: publishedEntityIds }, ...publicCommunityCriteria };
  if (cityId) query.cityId = cityId;
  if (interest) query.interests = interest;
  if (cursor) {
    if (!mongoose.Types.ObjectId.isValid(cursor)) throw new AppError("Invalid Community cursor", 400, "INVALID_CURSOR");
    query._id = { $in: publishedEntityIds, $lt: objectId(cursor) };
  }
  const communities = await Community.find(query).sort({ _id: -1 }).limit(safeLimit + 1);
  const hasMore = communities.length > safeLimit;
  const items = communities.slice(0, safeLimit).map((community) => PublicCommunitySchema.parse({
    ...toPublicCommunity(community), slug: publicationByCommunity.get(String(community._id)) ?? community.slug,
  }));
  return { items, nextCursor: hasMore ? items.at(-1)?.id : undefined };
};

export const getMembershipStatus = async (communityId: string, userId: string, profile = false) => {
  const community = await requireActiveCommunity(communityId);
  const membership = await CommunityMembership.findOne({ communityId: objectId(communityId), userId: objectId(userId, "user") });
  const data = { communityId, status: membership?.status ?? "none" as const, role: membership?.status === "active" ? membership.role : undefined };
  return { success: true, data, ...(profile ? { membershipPolicy: community.membershipPolicy, memberCount: community.memberCount } : {}) };
};

export const requestMembership = async (communityId: string, userId: string) => {
  const user = objectId(userId, "user");
  return withAccountTransaction(userId, async (session) => {
    const community = await Community.findOne({
      _id: objectId(communityId), status: "active", "moderation.status": MODERATION_STATUS.APPROVED,
    }).session(session);
    if (!community) throw new AppError("Community not found", 404, "NOT_FOUND");
    await lockMembershipCommunity(community, session);

    const filter = { communityId: community._id, userId: user };
    const existing = await CommunityMembership.findOne(filter).session(session);
    if (existing?.status === "banned") throw new AppError("Membership is blocked", 403, "MEMBERSHIP_BANNED");
    if (existing?.status === "active") return { communityId, status: existing.status, role: existing.role };
    if (existing?.status === "pending") return { communityId, status: existing.status };
    const status = community.membershipPolicy === "open" ? "active" : "pending";
    const joined = status === "active" ? { joinedAt: new Date() } : {};
    if (existing) {
      await CommunityMembership.updateOne(
        { _id: existing._id, status: "rejected" },
        {
          $set: { status, role: "member", ...joined },
          $unset: { reviewedBy: 1, reviewedAt: 1, ...(status === "pending" ? { joinedAt: 1 } : {}) },
        },
        { session },
      );
    } else {
      await CommunityMembership.create([{ ...filter, status, role: "member", ...joined }], { session });
    }
    if (status === "active") {
      await Community.updateOne({ _id: community._id }, { $inc: { memberCount: 1 } }, { session });
      return { communityId, status, role: "member" as const };
    }
    return { communityId, status };
  });
};

export const cancelMembershipRequest = async (communityId: string, userId: string) => {
  const result = await CommunityMembership.deleteOne({ communityId: objectId(communityId), userId: objectId(userId, "user"), status: "pending" });
  if (!result.deletedCount) throw new AppError("Pending membership request not found", 404, "NOT_FOUND");
};

export const leaveCommunity = async (communityId: string, userId: string) => {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      // Leaving is allowed while a Community is suspended, but a blocked or
      // unapproved Community remains unavailable. Other membership/content
      // operations continue to use requireActiveCommunity above.
      const community = await Community.findOne({
        _id: objectId(communityId),
        status: { $in: ["active", "suspended"] }, lifecycleState: { $ne: "closed" },
        "moderation.status": MODERATION_STATUS.APPROVED,
      }).session(session);
      if (!community) throw new AppError("Community not found", 404, "NOT_FOUND");
      const membership = await CommunityMembership.findOne({ communityId: community._id, userId: objectId(userId, "user"), status: "active" }).session(session);
      if (!membership) throw new AppError("Active membership not found", 404, "NOT_FOUND");
      if (membership.role === "owner" || String(community.owner) === userId) {
        throw new AppError("Transfer ownership before leaving", 409, "OWNER_CANNOT_LEAVE");
      }
      await lockMembershipCommunity(community, session);
      await CommunityMembership.deleteOne({ _id: membership._id, status: "active" }, { session });
      community.memberCount = await CommunityMembership.countDocuments({ communityId: community._id, status: "active" }).session(session);
      await community.save({ session });
    });
  } finally {
    await session.endSession();
  }
};

export const listMembershipRequests = async (communityId: string, userId: string) => {
  const { community } = await requireManager(communityId, userId);
  const memberships = await CommunityMembership.find({ communityId: community._id, status: "pending" }).sort({ createdAt: 1 }).populate("userId", "name profileImage");
  return memberships.map((membership) => {
    const user = membership.userId as unknown as { _id: mongoose.Types.ObjectId; name?: string; profileImage?: string };
    return ManagedCommunityMemberSchema.parse({
      userId: String(user._id), name: user.name ?? "Community member",
      ...(user.profileImage ? { profileImage: user.profileImage } : {}),
      role: membership.role, status: membership.status,
      ...(membership.joinedAt ? { joinedAt: membership.joinedAt.toISOString() } : {}),
    });
  });
};

export const listManagedMembers = async (communityId: string, userId: string) => {
  const { community } = await requireManager(communityId, userId);
  const memberships = await CommunityMembership.find({ communityId: community._id, status: { $in: ["active", "banned"] } })
    .select("role status joinedAt userId")
    .populate("userId", "name profileImage");
  return memberships.map((membership) => {
    const user = membership.userId as unknown as { _id: mongoose.Types.ObjectId; name?: string; profileImage?: string };
    return ManagedCommunityMemberSchema.parse({
      userId: String(user._id), name: user.name ?? "Community member",
      ...(user.profileImage ? { profileImage: user.profileImage } : {}),
      role: membership.role, status: membership.status,
      ...(membership.joinedAt ? { joinedAt: membership.joinedAt.toISOString() } : {}),
    });
  });
};

const notifyMembershipDecision = async (membership: ICommunityMembership, type: "membership_approved" | "membership_rejected", session: mongoose.ClientSession) => {
  if (!await tryLockActiveAccount(membership.userId, session)) return;
  await CommunityNotification.updateOne(
    { userId: membership.userId, eventKey: `membership:${membership._id}:${type}` },
    { $setOnInsert: { userId: membership.userId, communityId: membership.communityId, type, eventKey: `membership:${membership._id}:${type}` } },
    { upsert: true, session },
  );
};

export const applyMembershipAction = async (communityId: string, actorId: string, memberId: string, action: string) => {
  const session = await mongoose.startSession();
  let result: ICommunityMembership | { removed: true } | undefined;
  try {
    await session.withTransaction(async () => {
      const community = await Community.findById(objectId(communityId)).session(session);
      if (!community || community.status !== "active" || community.moderation.status !== MODERATION_STATUS.APPROVED) {
        throw new AppError("Community is unavailable", 404, "NOT_FOUND");
      }
      await lockMembershipCommunity(community, session);
      const actor = await CommunityMembership.findOne({ communityId: community._id, userId: objectId(actorId, "user"), status: "active" }).session(session);
      if (!actor || !["owner", "admin"].includes(actor.role)) throw new AppError("Community management permission required", 403, "FORBIDDEN");
      await lockActiveAccount(actorId, session);
      const target = await CommunityMembership.findOne({ communityId: community._id, userId: objectId(memberId, "user") }).session(session);
      if (!target) throw new AppError("Membership not found", 404, "NOT_FOUND");
      if (target.role === "owner" || String(community.owner) === String(target.userId)) throw new AppError("Owner membership is protected", 409, "OWNER_PROTECTED");
      if (String(target.userId) === actorId) throw new AppError("Cannot manage your own membership", 403, "SELF_MEMBERSHIP_ACTION");
      if (["assign_admin", "revoke_admin"].includes(action) && (actor.role !== "owner" || String(community.owner) !== String(actor.userId))) {
        throw new AppError("Only the Owner can manage Admin roles", 403, "OWNER_REQUIRED");
      }
      if (["remove", "ban", "unban"].includes(action) && actor.role !== "owner" && target.role === "admin") throw new AppError("Admins cannot manage other Admins", 403, "FORBIDDEN");

      const wasActive = target.status === "active";
      if (action === "approve" || action === "reject") {
        if (target.status !== "pending") throw new AppError("Only pending requests can be reviewed", 409, "INVALID_MEMBERSHIP_STATE");
        target.status = action === "approve" ? "active" : "rejected";
        target.reviewedBy = objectId(actorId, "user");
        target.reviewedAt = new Date();
        if (action === "approve") target.joinedAt = new Date();
        await target.save({ session });
        await notifyMembershipDecision(target, action === "approve" ? "membership_approved" : "membership_rejected", session);
      } else if (action === "remove" || action === "ban") {
        if (action === "remove") {
          if (target.status === "banned") throw new AppError("Unban the member before removing the record", 409, "INVALID_MEMBERSHIP_STATE");
          await CommunityMembership.deleteOne({ _id: target._id }, { session });
          result = { removed: true };
        } else {
          target.status = "banned";
          target.role = "member";
          target.joinedAt = undefined;
          await target.save({ session });
          result = target;
        }
      } else if (action === "unban") {
        if (target.status !== "banned") throw new AppError("Membership is not banned", 409, "INVALID_MEMBERSHIP_STATE");
        target.status = "rejected";
        target.role = "member";
        target.joinedAt = undefined;
        target.reviewedAt = undefined;
        target.reviewedBy = undefined;
        await target.save({ session });
        result = target;
      } else if (action === "assign_admin" || action === "revoke_admin") {
        if (target.status !== "active") throw new AppError("Only active members can receive roles", 409, "INVALID_MEMBERSHIP_STATE");
        if (action === "assign_admin") await lockActiveAccount(String(target.userId), session);
        target.role = action === "assign_admin" ? "admin" : "member";
        await target.save({ session });
        result = target;
      } else {
        throw new AppError("Unsupported membership action", 400, "VALIDATION_ERROR");
      }
      if (action === "approve" || action === "reject") result = target;
      if (wasActive !== (action !== "remove" && target.status === "active")) {
        community.memberCount = await CommunityMembership.countDocuments({ communityId: community._id, status: "active" }).session(session);
        await community.save({ session });
      }
    }, { timeoutMS: 15_000 });
  } finally {
    await session.endSession();
  }
  if (!result) throw new AppError("Membership action failed", 500, "MEMBERSHIP_ACTION_FAILED");
  if ("removed" in result) return result;
  return CommunityMembershipSchema.parse({
    id: String(result._id), communityId: String(result.communityId), userId: String(result.userId),
    role: result.role, status: result.status,
    ...(result.joinedAt ? { joinedAt: result.joinedAt.toISOString() } : {}),
  });
};

export const moderateCommunity = async (communityId: string, action: "approve" | "reject" | "suspend" | "block" | "restore", adminId: string, reason?: string) => {
  const session = await mongoose.startSession();
  try {
    const { response, published } = await session.withTransaction(async () => {
      await lockActiveAccount(adminId, session);
      const community = await findCommunity(communityId, session);
      if (!community.owner || community.lifecycleState === "closed") throw new AppError("Community is unavailable", 409, "COMMUNITY_UNAVAILABLE");
      if (action === "approve") {
        community.moderation.status = MODERATION_STATUS.APPROVED;
        community.moderation.reviewedBy = objectId(adminId, "admin");
        community.moderation.reviewedAt = new Date();
        community.moderation.rejectionComment = undefined;
        community.status = "active";
      } else if (action === "reject") {
        community.moderation.status = MODERATION_STATUS.REJECTED;
        community.moderation.reviewedBy = objectId(adminId, "admin");
        community.moderation.reviewedAt = new Date();
        community.moderation.rejectionComment = reason?.slice(0, 1000) || "Rejected by platform moderation";
      } else if (action === "restore") {
        if (community.moderation.status !== MODERATION_STATUS.APPROVED || community.status === "blocked") throw new AppError("Only suspended approved Communities can be restored", 409, "INVALID_MODERATION_STATE");
        community.status = "active";
      } else {
        if (community.moderation.status !== MODERATION_STATUS.APPROVED) throw new AppError("Only approved Communities can be suspended", 409, "INVALID_MODERATION_STATE");
        community.status = action === "suspend" ? "suspended" : "blocked";
      }
      await community.save({ session });

      const entityId = String(community._id);
      const existing = await Publication.findOne({ entityType: PUBLIC_CONTENT_TYPES.COMMUNITY, entityId }).session(session);
      const response = OwnerCommunitySchema.parse(toOwnerCommunity(community));
      if (action === "approve" || action === "restore") {
        const publication = existing ?? await createPublication({
          entityType: PUBLIC_CONTENT_TYPES.COMMUNITY,
          entityId,
          title: community.name,
          slug: community.slug,
          slugContext: "community",
          seoTitle: community.name,
          seoDescription: community.description,
        }, session);
        if (publication.status !== PUBLICATION_STATUS.PUBLISHED) {
          return { response, published: await publish(String(publication._id), session) };
        }
      } else if (existing?.status === PUBLICATION_STATUS.PUBLISHED) {
        await unpublish(String(existing._id), session);
      }
      return { response };
    }, { timeoutMS: 15_000 });

    if (published) {
      try {
        await notifyPublicationPublished(published);
      } catch (error) {
        console.error("Community publication event dispatch failed", error);
      }
    }
    return response;
  } finally {
    await session.endSession();
  }
};

export const listPendingCommunities = async () => {
  const items = await Community.find({ "moderation.status": MODERATION_STATUS.PENDING, owner: { $ne: null }, lifecycleState: { $ne: "closed" } }).sort({ createdAt: 1 });
  return items.map((community) => OwnerCommunitySchema.parse(toOwnerCommunity(community)));
};

export const listCommunitiesForAdmin = async () => {
  const items = await Community.find({ owner: { $ne: null }, lifecycleState: { $ne: "closed" } }).sort({ createdAt: -1 });
  return items.map((community) => OwnerCommunitySchema.parse(toOwnerCommunity(community)));
};
