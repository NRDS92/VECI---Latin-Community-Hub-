import mongoose, { type ClientSession } from "mongoose";
import {
  CommunityOwnershipTransferResponseSchema,
  CommunityClosureResponseSchema,
  CurrentCommunityClosureResponseSchema,
  CreateCommunityClosureRequestSchema,
  ReviewCommunityClosureRequestSchema,
  CommunityLifecycleResponseSchema,
  CommunityRecoveryResponseSchema,
  CreateCommunityRecoveryRequestSchema,
  DecideCommunityRecoveryConsentRequestSchema,
  ReviewCommunityRecoveryRequestSchema,
  CreateCommunityOwnershipTransferRequestSchema,
  DecideCommunityOwnershipTransferRequestSchema,
} from "@ndrs92/contracts";
import { AppError } from "../../shared/errors/AppError";
import { MODERATION_STATUS } from "../../shared/constants/moderation";
import { lockActiveAccount, withAccountTransaction } from "../users/active-account-lock";
import { User } from "../users/user.model";
import { Publication } from "../../shared/public-content/publication/publication.model";
import { PUBLIC_CONTENT_TYPES } from "../../shared/public-content/constants/public-content.types";
import { PUBLICATION_STATUS } from "../../shared/public-content/publication/publication-status";
import { publish } from "../../shared/public-content/publication/publication.service";
import { Community, CommunityMembership, type ICommunity } from "./community.models";
import { unpublishCommunity } from "./community-suspension.service";
import { CommunityLifecycleRequest, type LifecycleDecision } from "./community-lifecycle.model";

type Kind = "transfer" | "recovery" | "closure";
type LifecycleRequest = InstanceType<typeof CommunityLifecycleRequest>;

const objectId = (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new AppError("Invalid resource ID", 400, "INVALID_ID");
  return new mongoose.Types.ObjectId(id);
};
const denied = () => new AppError("Community lifecycle access denied", 403, "FORBIDDEN");
const conflict = () => new AppError("Community lifecycle state changed", 409, "COMMUNITY_LIFECYCLE_CONFLICT");
const stale = () => new AppError("Community lifecycle request revision changed", 409, "COMMUNITY_LIFECYCLE_STALE_REVISION");

async function getCommunity(id: string, session?: ClientSession) {
  const community = await Community.findById(objectId(id)).session(session ?? null);
  if (!community) throw new AppError("Community not found", 404, "NOT_FOUND");
  return community;
}

async function lockCommunity(community: ICommunity, session: ClientSession) {
  // Conflicts with the established membership, moderation and organizer guards.
  await Community.updateOne({ _id: community._id }, { $inc: { __v: 1 } }, { session, timestamps: false });
}

async function activeRole(community: ICommunity, userId: string, role: "owner" | "admin", session: ClientSession) {
  const edge = await CommunityMembership.findOne({
    communityId: community._id, userId: objectId(userId), role, status: "active",
  }).session(session);
  if (!edge || (role === "owner" && String(community.owner) !== userId)) throw denied();
  return edge;
}

function requireOperational(community: ICommunity) {
  if (!community.owner || (community.lifecycleState ?? "owned") !== "owned" || community.status !== "active" || community.moderation.status !== MODERATION_STATUS.APPROVED) {
    throw conflict();
  }
}

async function findRequest(communityId: string, requestId: string, kind: Kind, session?: ClientSession) {
  const record = await CommunityLifecycleRequest.findOne({
    _id: objectId(requestId), communityId: objectId(communityId), kind, redacted: false,
  }).session(session ?? null);
  if (!record) throw new AppError("Community lifecycle request not found", 404, "NOT_FOUND");
  return record;
}

const commonRecord = (record: LifecycleRequest, result?: LifecycleDecision) => ({
  id: String(record._id), communityId: String(record.communityId),
  revision: result?.revision ?? record.revision,
  createdAt: record.createdAt.toISOString(),
  updatedAt: (result?.updatedAt ?? record.updatedAt).toISOString(),
});

function saveDecision(record: LifecycleRequest, actorId: string, expectedRevision: number, decision: string): LifecycleDecision {
  record.revision++;
  const updatedAt = new Date();
  record.updatedAt = updatedAt;
  return {
    actorId: objectId(actorId), expectedRevision, decision, updatedAt, revision: record.revision,
    status: record.status ?? undefined, consent: record.consent ?? undefined,
    platformReview: record.platformReview ?? undefined, assignment: record.assignment ?? undefined,
  };
}

function appliedDecision(record: LifecycleRequest, applied: LifecycleDecision | null | undefined, actorId: string, revision: number, decision: string) {
  if (applied && String(applied.actorId) === actorId && applied.expectedRevision === revision && applied.decision === decision) {
    return applied;
  }
  if (record.revision !== revision) throw stale();
  if (applied) throw conflict();
}

function transferResponse(record: LifecycleRequest, result?: LifecycleDecision) {
  return CommunityOwnershipTransferResponseSchema.parse({
    success: true, data: {
      ...commonRecord(record, result), ownerId: record.ownerId?.toString(),
      successorId: record.successorId?.toString(), status: result?.status ?? record.status,
    },
  });
}

export async function createTransfer(communityId: string, actorId: string, input: unknown) {
  const { successorId } = CreateCommunityOwnershipTransferRequestSchema.parse(input);
  const successor = objectId(successorId).toString();
  if (actorId === successor) throw denied();
  return withAccountTransaction(actorId, async (session) => {
    await lockActiveAccount(successor, session);
    const community = await getCommunity(communityId, session);
    requireOperational(community);
    await activeRole(community, actorId, "owner", session);
    await activeRole(community, successor, "admin", session);
    await lockCommunity(community, session);
    const [record] = await CommunityLifecycleRequest.create([{
      communityId: community._id, kind: "transfer", ownerId: objectId(actorId),
      successorId: objectId(successor), ownershipRevision: community.ownershipRevision ?? 0, status: "pending",
    }], { session });
    return transferResponse(record);
  });
}

export async function readTransfer(communityId: string, requestId: string, actorId: string) {
  const record = await findRequest(communityId, requestId, "transfer");
  if (String(record.ownerId) !== actorId && String(record.successorId) !== actorId) throw denied();
  return transferResponse(record);
}

export async function decideTransfer(communityId: string, requestId: string, actorId: string, input: unknown) {
  const { expectedRevision, decision } = DecideCommunityOwnershipTransferRequestSchema.parse(input);
  return withAccountTransaction(actorId, async (session) => {
    const record = await findRequest(communityId, requestId, "transfer", session);
    if (String(record.successorId) !== actorId) throw denied();
    const replay = appliedDecision(record, record.successorDecision, actorId, expectedRevision, decision);
    if (replay) return transferResponse(record, replay);
    const community = await getCommunity(communityId, session);
    requireOperational(community);
    const ownerId = String(record.ownerId);
    if (String(community.owner) !== ownerId || record.status !== "pending"
      || record.ownershipRevision !== (community.ownershipRevision ?? 0)) throw conflict();
    if (decision === "accept") {
      await lockActiveAccount(ownerId, session);
      const oldOwner = await activeRole(community, ownerId, "owner", session);
      const successor = await activeRole(community, actorId, "admin", session);
      oldOwner.role = "member";
      successor.role = "owner";
      community.owner = successor.userId;
      community.ownershipRevision = (community.ownershipRevision ?? 0) + 1;
      await oldOwner.save({ session });
      await successor.save({ session });
      await community.save({ session });
    } else {
      await lockCommunity(community, session);
    }
    record.status = decision === "accept" ? "completed" : "declined";
    record.successorDecision = saveDecision(record, actorId, expectedRevision, decision);
    await record.save({ session });
    return transferResponse(record, record.successorDecision);
  });
}

function requireOwnerless(community: ICommunity, suspensionId = community.suspensionId) {
  if (community.lifecycleState !== "ownerless" || community.owner || !suspensionId
    || !suspensionId.equals(community.suspensionId)) throw conflict();
}

async function requirePlatform(actorId: string, session?: ClientSession) {
  if (!await User.exists({ _id: objectId(actorId), role: "admin", accountStatus: { $ne: "pending_deletion" } }).session(session ?? null)) {
    throw denied();
  }
}

function recoveryResponse(record: LifecycleRequest, result?: LifecycleDecision) {
  return CommunityRecoveryResponseSchema.parse({
    success: true, data: {
      ...commonRecord(record, result), applicantId: record.applicantId?.toString(),
      successorId: record.successorId?.toString(), consent: result?.consent ?? record.consent,
      platformReview: result?.platformReview ?? record.platformReview, assignment: result?.assignment ?? record.assignment,
    },
  });
}

export async function createRecovery(communityId: string, actorId: string, input: unknown) {
  const successorId = objectId(CreateCommunityRecoveryRequestSchema.parse(input).successorId).toString();
  return withAccountTransaction(actorId, async (session) => {
    if (actorId !== successorId) await lockActiveAccount(successorId, session);
    const community = await getCommunity(communityId, session);
    requireOwnerless(community);
    await activeRole(community, actorId, "admin", session);
    await activeRole(community, successorId, "admin", session);
    await lockCommunity(community, session);
    const [record] = await CommunityLifecycleRequest.create([{
      communityId: community._id, kind: "recovery", applicantId: objectId(actorId),
      successorId: objectId(successorId), suspensionId: community.suspensionId,
      consent: "pending", platformReview: "pending", assignment: "pending",
    }], { session });
    return recoveryResponse(record);
  });
}

export async function readRecovery(communityId: string, requestId: string, actorId: string, platform = false) {
  const record = await findRequest(communityId, requestId, "recovery");
  if (platform) await requirePlatform(actorId);
  else if (String(record.applicantId) !== actorId && String(record.successorId) !== actorId) throw denied();
  return recoveryResponse(record);
}

async function assignRecovery(community: ICommunity, record: LifecycleRequest, actorId: string, session: ClientSession) {
  const applicantId = String(record.applicantId);
  const successorId = String(record.successorId);
  const participants = [...new Set([applicantId, successorId])].sort();
  for (const id of participants) {
    if (id !== actorId) await lockActiveAccount(id, session);
    await activeRole(community, id, "admin", session);
  }
  if (await CommunityMembership.exists({ communityId: community._id, role: "owner" }).session(session)) throw conflict();
  const successor = await activeRole(community, successorId, "admin", session);
  successor.role = "owner";
  community.owner = successor.userId;
  community.lifecycleState = "owned";
  // A prior moderation suspension or block survives lifecycle recovery.
  community.status = community.statusBeforeOwnerless ?? "suspended";
  const republish = community.publishedBeforeOwnerless && community.status === "active"
    && community.moderation.status === MODERATION_STATUS.APPROVED;
  community.statusBeforeOwnerless = undefined;
  community.publishedBeforeOwnerless = undefined;
  community.suspensionId = undefined;
  community.ownershipRevision = (community.ownershipRevision ?? 0) + 1;
  await successor.save({ session });
  await community.save({ session });
  if (republish) {
    const publication = await Publication.findOne({
      entityType: PUBLIC_CONTENT_TYPES.COMMUNITY, entityId: String(community._id),
    }).session(session);
    if (!publication) throw conflict();
    if (publication.status !== PUBLICATION_STATUS.PUBLISHED) await publish(String(publication._id), session);
  }
  record.assignment = "completed";
}

export async function decideRecovery(communityId: string, requestId: string, actorId: string, input: unknown, platform = false) {
  const { expectedRevision, decision } = platform ? ReviewCommunityRecoveryRequestSchema.parse(input)
    : DecideCommunityRecoveryConsentRequestSchema.parse(input);
  return withAccountTransaction(actorId, async (session) => {
    const record = await findRequest(communityId, requestId, "recovery", session);
    const receipt = platform ? "reviewDecision" : "successorDecision";
    if (platform) await requirePlatform(actorId, session);
    else if (String(record.successorId) !== actorId) throw denied();
    const replay = appliedDecision(record, record[receipt], actorId, expectedRevision, decision);
    if (replay) return recoveryResponse(record, replay);

    const community = await getCommunity(communityId, session);
    if (!record.suspensionId) throw conflict();
    requireOwnerless(community, record.suspensionId);
    if (record.consent === "declined" || record.platformReview === "rejected" || record.assignment === "completed") throw conflict();
    if (platform) record.platformReview = decision === "approve" ? "approved" : "rejected";
    else {
      await activeRole(community, actorId, "admin", session);
      record.consent = decision === "accept" ? "accepted" : "declined";
    }
    await lockCommunity(community, session);
    if (record.consent === "accepted" && record.platformReview === "approved") {
      await assignRecovery(community, record, actorId, session);
    }
    record[receipt] = saveDecision(record, actorId, expectedRevision, decision);
    await record.save({ session });
    return recoveryResponse(record, record[receipt]);
  });
}

export async function readLifecycle(communityId: string, actorId: string, platform = false) {
  const community = await getCommunity(communityId);
  if (platform) await requirePlatform(actorId);
  else if (!await CommunityMembership.exists({
    communityId: community._id, userId: objectId(actorId), status: "active", role: { $in: ["owner", "admin"] },
  })) throw denied();
  const lifecycleState = community.lifecycleState ?? "owned";
  const details = lifecycleState === "ownerless"
    ? { status: "suspended", lifecycleReason: "owner_account_deleted" }
    : lifecycleState === "closed"
      ? { lifecycleReason: "voluntary_closure_approved" }
      : { status: community.status };
  return CommunityLifecycleResponseSchema.parse({
    success: true, data: {
      communityId: String(community._id), lifecycleState, ownerId: community.owner?.toString() ?? null,
      moderationStatus: community.moderation.status.toLowerCase(), updatedAt: community.updatedAt.toISOString(), ...details,
    },
  });
}

function closureResponse(record: LifecycleRequest, result?: LifecycleDecision) {
  return CommunityClosureResponseSchema.parse({
    success: true, data: {
      ...commonRecord(record, result), ownerId: record.ownerId?.toString(), status: result?.status ?? record.status,
    },
  });
}

const closureFilter = (community: ICommunity, ownerId: string) => ({
  communityId: community._id, kind: "closure", ownerId: objectId(ownerId),
  ownershipRevision: community.ownershipRevision ?? 0, redacted: false,
});

export async function readCurrentClosure(communityId: string, actorId: string) {
  const community = await getCommunity(communityId);
  if (String(community.owner) !== actorId || !await CommunityMembership.exists({
    communityId: community._id, userId: objectId(actorId), role: "owner", status: "active",
  })) throw denied();
  const filter = closureFilter(community, actorId);
  const record = await CommunityLifecycleRequest.findOne({ ...filter, status: "pending" }).sort({ _id: -1 })
    ?? await CommunityLifecycleRequest.findOne(filter).sort({ _id: -1 });
  return CurrentCommunityClosureResponseSchema.parse({ success: true, data: record ? closureResponse(record).data : null });
}

export async function createClosure(communityId: string, actorId: string, input: unknown) {
  CreateCommunityClosureRequestSchema.parse(input ?? {});
  return withAccountTransaction(actorId, async (session) => {
    const community = await getCommunity(communityId, session);
    requireOperational(community);
    await activeRole(community, actorId, "owner", session);
    await lockCommunity(community, session);
    const filter = { ...closureFilter(community, actorId), status: "pending" };
    const pending = await CommunityLifecycleRequest.findOne(filter).sort({ _id: -1 }).session(session);
    if (pending) return closureResponse(pending);
    const [record] = await CommunityLifecycleRequest.create([filter], { session });
    return closureResponse(record);
  });
}

export async function readClosure(communityId: string, requestId: string, actorId: string, platform = false) {
  const record = await findRequest(communityId, requestId, "closure");
  if (platform) await requirePlatform(actorId);
  else if (String(record.ownerId) !== actorId) throw denied();
  return closureResponse(record);
}

export async function reviewClosure(communityId: string, requestId: string, actorId: string, input: unknown) {
  const { expectedRevision, decision } = ReviewCommunityClosureRequestSchema.parse(input);
  return withAccountTransaction(actorId, async (session) => {
    await requirePlatform(actorId, session);
    const record = await findRequest(communityId, requestId, "closure", session);
    const replay = appliedDecision(record, record.reviewDecision, actorId, expectedRevision, decision);
    if (replay) return closureResponse(record, replay);

    const community = await getCommunity(communityId, session);
    if ((community.lifecycleState ?? "owned") !== "owned" || !community.owner || record.status !== "pending"
      || record.ownershipRevision !== (community.ownershipRevision ?? 0)
      || String(record.ownerId) !== String(community.owner)) throw conflict();
    const ownerId = String(community.owner);
    if (ownerId !== actorId) await lockActiveAccount(ownerId, session);
    await activeRole(community, ownerId, "owner", session);
    if (decision === "approve") {
      community.lifecycleState = "closed";
      if (community.status === "active") community.status = "suspended";
      community.ownershipRevision = (community.ownershipRevision ?? 0) + 1;
      await community.save({ session });
      await unpublishCommunity(objectId(String(community._id)), session);
    } else {
      await lockCommunity(community, session);
    }

    record.status = decision === "approve" ? "approved" : "rejected";
    record.reviewDecision = saveDecision(record, actorId, expectedRevision, decision);
    await record.save({ session });
    return closureResponse(record, record.reviewDecision);
  });
}
