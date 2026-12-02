import mongoose from "mongoose";
import {
  CreateFreelancerRequestSchema, UpdateFreelancerRequestSchema, PublicFreelancerSchema, OwnerFreelancerSchema,
  type ParsedCreateFreelancerRequest, type UpdateFreelancerRequest,
} from "@ndrs92/contracts";
import { Freelancer } from "./freelancer.model";
import { User } from "../users/user.model";
import { toOwnerFreelancer, toPublicFreelancer } from "./freelancer.mapper";
import { AppError } from "../../shared/errors/AppError";
import { generateUniqueSlug } from "../../shared/slug/slug.service";
import { reserveResourceQuota } from "../entitlements/entitlements.service";
import { resolveBySlug } from "../../shared/public-content/resolver/public-content.resolver";
import { Publication } from "../../shared/public-content/publication/publication.model";
import { PUBLIC_CONTENT_TYPES } from "../../shared/public-content/constants/public-content.types";
import { PUBLICATION_STATUS } from "../../shared/public-content/publication/publication-status";
import { createPublication, publish, unpublish } from "../../shared/public-content/publication/publication.service";

const objectId = (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new AppError("Invalid Freelancer ID", 400, "INVALID_ID");
  return new mongoose.Types.ObjectId(id);
};

export const createFreelancer = async (input: unknown, ownerId: string) => {
  const data: ParsedCreateFreelancerRequest = CreateFreelancerRequestSchema.parse(input);
  const owner = objectId(ownerId);
  const slug = await generateUniqueSlug({ model: Freelancer, value: data.displayName });
  const session = await mongoose.startSession();
  let created: InstanceType<typeof Freelancer> | undefined;
  try {
    await session.withTransaction(async () => {
      await reserveResourceQuota(session, ownerId, "freelancer");
      const [document] = await Freelancer.create([{
        ...data, ownerId: owner, slug, moderation: { status: "PENDING" }, status: "active",
      }], { session });
      created = document;
    });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      throw new AppError("The Freelancer profile allowance has been reached.", 409, "RESOURCE_LIMIT_REACHED", { resourceType: "freelancer", limit: 1 });
    }
    throw error;
  } finally { await session.endSession(); }
  if (!created) throw new AppError("Freelancer creation failed", 500, "CREATE_FAILED");
  return OwnerFreelancerSchema.parse(toOwnerFreelancer(created));
};

export const getMyFreelancers = async (ownerId: string) => {
  const owner = objectId(ownerId);
  const records = await Freelancer.find({ ownerId: owner }).sort({ createdAt: -1 });
  return records.map(toOwnerFreelancer);
};

export const getOwnerFreelancer = async (id: string, ownerId: string) => {
  const record = await Freelancer.findById(objectId(id));
  if (!record) throw new AppError("Freelancer not found", 404, "NOT_FOUND");
  if (String(record.ownerId) !== ownerId) throw new AppError("Unauthorized", 403, "FORBIDDEN");
  return toOwnerFreelancer(record);
};

export const updateFreelancer = async (id: string, ownerId: string, input: UpdateFreelancerRequest) => {
  const data = UpdateFreelancerRequestSchema.parse(input);
  const record = await Freelancer.findById(objectId(id));
  if (!record) throw new AppError("Freelancer not found", 404, "NOT_FOUND");
  if (String(record.ownerId) !== ownerId) throw new AppError("Unauthorized", 403, "FORBIDDEN");
  if (record.status === "blocked") throw new AppError("This Freelancer profile is blocked", 403, "FREELANCER_BLOCKED");
  const previousModerationStatus = record.moderation.status;
  const { images, contact, pricing, ...scalars } = data;
  Object.assign(record, scalars);
  if (images) {
    const nextImages = { ...record.images, profile: images.profile ?? record.images.profile, gallery: images.gallery ?? record.images.gallery };
    if (images.cover === null) delete nextImages.cover;
    else if (images.cover !== undefined) nextImages.cover = images.cover;
    record.images = nextImages;
  }
  if (contact) {
    const next = { ...record.contact } as Record<string, string | undefined>;
    for (const [key, value] of Object.entries(contact)) {
      if (value === null) delete next[key]; else if (value !== undefined) next[key] = value;
    }
    record.contact = next;
  }
  if (pricing !== undefined) record.pricing = pricing ?? undefined;
  if (previousModerationStatus === "REJECTED") {
    record.moderation.status = "PENDING";
    record.moderation.reviewedBy = undefined;
    record.moderation.reviewedAt = undefined;
    record.moderation.rejectionReason = undefined;
    record.moderation.rejectionComment = undefined;
  }
  await record.save();
  if (previousModerationStatus === "APPROVED") {
    const publication = await Publication.findOne({ entityType: PUBLIC_CONTENT_TYPES.FREELANCER, entityId: String(record._id) });
    if (publication?.status === PUBLICATION_STATUS.PUBLISHED) {
      publication.seoTitle = record.headline;
      publication.seoDescription = record.description;
      await publication.save();
    }
  }
  return OwnerFreelancerSchema.parse(toOwnerFreelancer(record));
};

/**
 * Deletes a Freelancer and its public publication atomically. Updating the
 * owner's quota lock serializes this release with concurrent profile creates.
 */
export const deleteFreelancer = async (id: string, ownerId: string): Promise<void> => {
  const freelancerId = objectId(id);
  const authenticatedOwnerId = objectId(ownerId);
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const record = await Freelancer.findById(freelancerId).session(session);
      if (!record) throw new AppError("Freelancer not found", 404, "NOT_FOUND");
      if (!record.ownerId.equals(authenticatedOwnerId)) throw new AppError("Unauthorized", 403, "FORBIDDEN");

      // Share the same write lock used by reserveResourceQuota before releasing
      // the Freelancer slot, so a concurrent create is serialized by MongoDB.
      const owner = await User.findByIdAndUpdate(
        authenticatedOwnerId,
        { $inc: { resourceQuotaLockVersion: 1 } },
        { returnDocument: "after", session },
      );
      if (!owner) throw new AppError("User not found", 404, "USER_NOT_FOUND");

      const deletion = await Freelancer.deleteOne({ _id: freelancerId, ownerId: authenticatedOwnerId }, { session });
      if (deletion.deletedCount !== 1) throw new AppError("Freelancer not found", 404, "NOT_FOUND");

      await Publication.deleteOne(
        { entityType: PUBLIC_CONTENT_TYPES.FREELANCER, entityId: String(freelancerId) },
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
};

export const getPublicFreelancer = async (slug: string) => {
  const resolved = await resolveBySlug(slug);
  if (!("displayName" in resolved.entity) || !("contact" in resolved.entity)) {
    throw new AppError("Freelancer not found", 404, "NOT_FOUND");
  }
  return PublicFreelancerSchema.parse(resolved.entity);
};

export const discoverFreelancers = async ({ cityId, category, search, page = 1, limit = 20 }: { cityId?: string; category?: string; search?: string; page?: number; limit?: number }) => {
  const safePage = Math.max(1, Math.floor(page));
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
  const publications = await Publication.find({ entityType: PUBLIC_CONTENT_TYPES.FREELANCER, status: PUBLICATION_STATUS.PUBLISHED }).select("entityId slug").lean();
  if (!publications.length) return { items: [], page: safePage, hasMore: false };
  const slugById = new Map(publications.map(({ entityId, slug }) => [entityId, slug]));
  const query: Record<string, unknown> = { _id: { $in: publications.map(({ entityId }) => entityId) }, status: "active", "moderation.status": "APPROVED" };
  if (cityId) query.cityId = cityId;
  if (category) query.category = category;
  if (search?.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    query.$or = [{ displayName: regex }, { headline: regex }, { specialties: regex }, { services: regex }];
  }
  const records = await Freelancer.find(query).sort({ createdAt: -1, _id: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit + 1);
  const hasMore = records.length > safeLimit;
  const items = records.slice(0, safeLimit).map((record) => toPublicFreelancer(record, slugById.get(String(record._id))));
  return { items, page: safePage, hasMore };
};

export const listFreelancersForAdmin = async (pendingOnly = false) => {
  const query = pendingOnly ? { "moderation.status": "PENDING" } : {};
  const records = await Freelancer.find(query).sort({ createdAt: 1 });
  return records.map(toOwnerFreelancer);
};

export const moderateFreelancer = async (id: string, action: "approve" | "reject" | "block" | "restore", adminId: string, reason?: string) => {
  const record = await Freelancer.findById(objectId(id));
  if (!record) throw new AppError("Freelancer not found", 404, "NOT_FOUND");
  const reviewer = objectId(adminId);
  if (action === "approve") {
    record.moderation.status = "APPROVED";
    record.status = "active";
    record.moderation.reviewedBy = reviewer;
    record.moderation.reviewedAt = new Date();
    record.moderation.rejectionComment = undefined;
  } else if (action === "reject") {
    record.moderation.status = "REJECTED";
    record.moderation.reviewedBy = reviewer;
    record.moderation.reviewedAt = new Date();
    record.moderation.rejectionComment = reason?.slice(0, 1000) || "Rejected by platform moderation";
  } else if (action === "block") {
    if (record.moderation.status !== "APPROVED") throw new AppError("Only approved profiles can be blocked", 409, "INVALID_MODERATION_STATE");
    record.status = "blocked";
  } else {
    if (record.moderation.status !== "APPROVED" || record.status !== "blocked") throw new AppError("Only blocked approved profiles can be restored", 409, "INVALID_MODERATION_STATE");
    record.status = "active";
  }
  const previousModeration = { ...record.moderation };
  const previousStatus = record.status;
  const previousSlug = record.slug;
  await record.save();
  const entityId = String(record._id);
  if (action === "approve") {
    try {
      const existingPublication = await Publication.findOne({ entityType: PUBLIC_CONTENT_TYPES.FREELANCER, entityId });
      const publication = existingPublication || await createPublication({ entityType: PUBLIC_CONTENT_TYPES.FREELANCER, entityId, title: record.displayName, slug: record.slug, slugContext: "freelancer", seoTitle: record.headline, seoDescription: record.description });
      record.slug = publication.slug;
      await record.save();
      if (publication.status !== PUBLICATION_STATUS.PUBLISHED) await publish(String(publication._id));
    } catch (error) {
      Object.assign(record.moderation, previousModeration);
      record.status = previousStatus;
      record.slug = previousSlug;
      await record.save();
      throw error;
    }
  } else if (action === "restore") {
    const publication = await Publication.findOne({ entityType: PUBLIC_CONTENT_TYPES.FREELANCER, entityId });
    if (publication && publication.status !== PUBLICATION_STATUS.PUBLISHED) await publish(String(publication._id));
  } else {
    const publication = await Publication.findOne({ entityType: PUBLIC_CONTENT_TYPES.FREELANCER, entityId });
    if (publication?.status === PUBLICATION_STATUS.PUBLISHED) await unpublish(String(publication._id));
  }
  return OwnerFreelancerSchema.parse(toOwnerFreelancer(record));
};
