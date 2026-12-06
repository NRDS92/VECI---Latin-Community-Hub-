import { z } from "zod";
import {
  CommunityModerationStatusSchema,
  CommunityNotificationSchema,
  CommunityStatusSchema,
  OwnerCommunitySchema,
} from "./community.schema.js";

const id = OwnerCommunitySchema.shape.ownerId.min(1);
const revision = z.number().int().nonnegative();
const timestamp = OwnerCommunitySchema.shape.updatedAt;
const privateRecord = {
  id,
  communityId: id,
  revision,
  createdAt: timestamp,
  updatedAt: timestamp,
};
const successor = { successorId: id };
const successorDecision = {
  expectedRevision: revision,
  decision: z.enum(["accept", "decline"]),
};
const platformDecision = {
  expectedRevision: revision,
  decision: z.enum(["approve", "reject"]),
};

export const CreateCommunityOwnershipTransferRequestSchema = z.strictObject(successor);
export const DecideCommunityOwnershipTransferRequestSchema = z.strictObject(successorDecision);

export const CommunityOwnershipTransferSchema = z.strictObject({
  ...privateRecord,
  ...successor,
  ownerId: id,
  status: z.enum(["pending", "completed", "declined"]),
}).refine(({ ownerId, successorId }) => ownerId !== successorId, {
  path: ["successorId"],
  message: "The successor must differ from the current Owner",
});

export const CreateCommunityRecoveryRequestSchema = z.strictObject(successor);
export const DecideCommunityRecoveryConsentRequestSchema = z.strictObject(successorDecision);
export const ReviewCommunityRecoveryRequestSchema = z.strictObject(platformDecision);

export const CommunityRecoveryRequestSchema = z.strictObject({
  ...privateRecord,
  ...successor,
  applicantId: id,
  consent: z.enum(["pending", "accepted", "declined"]),
  platformReview: z.enum(["pending", "approved", "rejected"]),
  assignment: z.enum(["pending", "completed"]),
}).refine(({ assignment, consent, platformReview }) =>
  assignment === "pending" || (consent === "accepted" && platformReview === "approved"), {
  path: ["assignment"],
  message: "Completed recovery requires successor consent and platform approval",
});

export const CreateCommunityClosureRequestSchema = z.strictObject({});
export const ReviewCommunityClosureRequestSchema = z.strictObject(platformDecision);

export const CommunityClosureRequestSchema = z.strictObject({
  ...privateRecord,
  ownerId: id,
  status: z.enum(["pending", "approved", "rejected"]),
});

const lifecycle = {
  communityId: id,
  moderationStatus: CommunityModerationStatusSchema,
  updatedAt: timestamp,
};

export const CommunityLifecycleSchema = z.discriminatedUnion("lifecycleState", [
  z.strictObject({
    ...lifecycle,
    lifecycleState: z.literal("owned"),
    ownerId: id,
    status: CommunityStatusSchema,
  }),
  z.strictObject({
    ...lifecycle,
    lifecycleState: z.literal("ownerless"),
    ownerId: z.null(),
    status: z.literal("suspended"),
    lifecycleReason: z.literal("owner_account_deleted"),
  }),
  z.strictObject({
    ...lifecycle,
    lifecycleState: z.literal("closed"),
    ownerId: id.nullable(),
    lifecycleReason: z.literal("voluntary_closure_approved"),
  }),
]);

export const CommunitySuspensionNoticeSchema = CommunityNotificationSchema.extend({
  type: z.literal("community_suspended"),
  eventId: id,
  eventKey: CommunityNotificationSchema.shape.eventKey.min(1),
}).strict();

function successResponse<T extends z.ZodType>(data: T) {
  return z.strictObject({ success: z.literal(true), data });
}

export const CommunityOwnershipTransferResponseSchema = successResponse(CommunityOwnershipTransferSchema);
export const CommunityRecoveryResponseSchema = successResponse(CommunityRecoveryRequestSchema);
export const CommunityClosureResponseSchema = successResponse(CommunityClosureRequestSchema);
export const CommunityLifecycleResponseSchema = successResponse(CommunityLifecycleSchema);
export const CommunitySuspensionNoticesResponseSchema = successResponse(z.array(CommunitySuspensionNoticeSchema));

export const CommunityLifecycleConflictResponseSchema = z.strictObject({
  success: z.literal(false),
  message: z.string(),
  code: z.enum(["COMMUNITY_LIFECYCLE_STALE_REVISION", "COMMUNITY_LIFECYCLE_CONFLICT"]),
});

export type CreateCommunityOwnershipTransferRequest = z.infer<typeof CreateCommunityOwnershipTransferRequestSchema>;
export type DecideCommunityOwnershipTransferRequest = z.infer<typeof DecideCommunityOwnershipTransferRequestSchema>;
export type CommunityOwnershipTransfer = z.infer<typeof CommunityOwnershipTransferSchema>;
export type CreateCommunityRecoveryRequest = z.infer<typeof CreateCommunityRecoveryRequestSchema>;
export type DecideCommunityRecoveryConsentRequest = z.infer<typeof DecideCommunityRecoveryConsentRequestSchema>;
export type ReviewCommunityRecoveryRequest = z.infer<typeof ReviewCommunityRecoveryRequestSchema>;
export type CommunityRecoveryRequest = z.infer<typeof CommunityRecoveryRequestSchema>;
export type CreateCommunityClosureRequest = z.infer<typeof CreateCommunityClosureRequestSchema>;
export type ReviewCommunityClosureRequest = z.infer<typeof ReviewCommunityClosureRequestSchema>;
export type CommunityClosureRequest = z.infer<typeof CommunityClosureRequestSchema>;
export type CommunityLifecycle = z.infer<typeof CommunityLifecycleSchema>;
export type CommunitySuspensionNotice = z.infer<typeof CommunitySuspensionNoticeSchema>;
export type CommunityOwnershipTransferResponse = z.infer<typeof CommunityOwnershipTransferResponseSchema>;
export type CommunityRecoveryResponse = z.infer<typeof CommunityRecoveryResponseSchema>;
export type CommunityClosureResponse = z.infer<typeof CommunityClosureResponseSchema>;
export type CommunityLifecycleResponse = z.infer<typeof CommunityLifecycleResponseSchema>;
export type CommunitySuspensionNoticesResponse = z.infer<typeof CommunitySuspensionNoticesResponseSchema>;
export type CommunityLifecycleConflictResponse = z.infer<typeof CommunityLifecycleConflictResponseSchema>;

export const CurrentCommunityClosureResponseSchema = successResponse(CommunityClosureRequestSchema.nullable());
