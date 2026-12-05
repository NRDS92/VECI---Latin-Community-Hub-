import { z } from "zod";
import {
  CommunityPostSchema,
  CreateCommunityPostSchema,
  UpdateCommunityPostSchema,
} from "./community.schema.js";

export const CommunityPostVisibilitySchema = z.enum(["internal", "public"]);
export const CommunityPublicPublishingPermissionSchema = z.enum(["active_members", "admins_and_owners"]);
export const CommunityPostApprovalPolicySchema = z.enum(["direct", "prior_approval"]);
export const CommunityPostApprovalStatusSchema = z.enum(["not_required", "pending", "approved", "rejected"]);
export const CommunityPostModerationStatusSchema = z.enum(["active", "hidden", "removed"]);

const revision = z.number().int().nonnegative();
const expectedRevision = { expectedRevision: revision };
const config = {
  publicPublishingPermission: CommunityPublicPublishingPermissionSchema,
  approvalPolicy: CommunityPostApprovalPolicySchema,
};

export const CommunityPublishingConfigSchema = z.strictObject({
  publicPublishingPermission: config.publicPublishingPermission.default("active_members"),
  approvalPolicy: config.approvalPolicy.default("direct"),
});

export const UpdateCommunityPublishingConfigRequestSchema = z.strictObject({
  ...expectedRevision,
  publicPublishingPermission: config.publicPublishingPermission.optional(),
  approvalPolicy: config.approvalPolicy.optional(),
}).refine(({ approvalPolicy, publicPublishingPermission }) =>
  approvalPolicy !== undefined || publicPublishingPermission !== undefined, "At least one policy field is required");

export const CreateCommunityPublishingPostRequestSchema = CreateCommunityPostSchema.extend({
  visibility: CommunityPostVisibilitySchema.default("internal"),
}).strict();

export const UpdateCommunityPublishingPostRequestSchema = UpdateCommunityPostSchema.extend({
  ...expectedRevision,
  visibility: CommunityPostVisibilitySchema.optional(),
}).strict().refine(({ text, images, visibility }) =>
  text !== undefined || images !== undefined || visibility !== undefined, "At least one post field is required");

export const ChangeCommunityPostVisibilityRequestSchema = z.strictObject({
  ...expectedRevision,
  visibility: CommunityPostVisibilitySchema,
});

export const RestrictCommunityPostVisibilityRequestSchema = z.strictObject(expectedRevision);

export const ReviewCommunityPublishingPostRequestSchema = z.strictObject({
  ...expectedRevision,
  decision: z.enum(["approve", "reject"]),
});

export const ModerateCommunityPublishingPostRequestSchema = z.strictObject({
  ...expectedRevision,
  status: CommunityPostModerationStatusSchema.exclude(["active"]),
});

const visibilityFields = {
  visibility: CommunityPostVisibilitySchema,
  effectiveVisibility: CommunityPostVisibilitySchema,
  revision,
};

const publicApproval = CommunityPostApprovalStatusSchema.extract(["not_required", "approved"]);

function isPublicEligible(post: {
  visibility: z.infer<typeof CommunityPostVisibilitySchema>;
  effectiveVisibility: z.infer<typeof CommunityPostVisibilitySchema>;
  approvalStatus: z.infer<typeof CommunityPostApprovalStatusSchema>;
}) {
  return post.effectiveVisibility === "internal"
    || (post.visibility === "public" && publicApproval.safeParse(post.approvalStatus).success);
}

// Explicit allowlist for anonymous list and detail. Routing must filter records
// before mapping and construct these fields from eligible content.
export const PublicCommunityPublishingPostSchema = CommunityPostSchema.pick({
  id: true,
  communityId: true,
  type: true,
  text: true,
  images: true,
  createdAt: true,
}).extend({ visibility: z.literal("public") }).strict();

export const MemberCommunityPublishingPostSchema = CommunityPostSchema.extend({
  ...visibilityFields,
  approvalStatus: publicApproval,
}).strict().refine(isPublicEligible, {
  path: ["effectiveVisibility"],
  message: "Effective public visibility requires public visibility and eligible approval",
});

// The authenticated author and authorized reviewers use a separate projection
// when policy allows them to see pending or moderated content.
export const AuthorizedCommunityPublishingPostSchema = CommunityPostSchema.extend({
  ...visibilityFields,
  approvalStatus: CommunityPostApprovalStatusSchema,
  moderationStatus: CommunityPostModerationStatusSchema,
  visibilityRestricted: z.boolean(),
  publicationRevision: revision,
  approvedPublicationRevision: revision.optional(),
}).strict().refine((post) => isPublicEligible(post)
  && (!post.visibilityRestricted || post.visibility === "internal")
  && (post.effectiveVisibility === "internal" || post.moderationStatus === "active")
  && (post.approvalStatus === "approved"
    ? post.approvedPublicationRevision === post.publicationRevision
    : post.approvedPublicationRevision === undefined), {
  path: ["effectiveVisibility"],
  message: "Visibility, moderation and approval must apply to the current publication revision",
});

function response<T extends z.ZodType>(data: T) {
  return z.strictObject({ success: z.literal(true), data });
}

function page<T extends z.ZodType>(item: T) {
  return z.strictObject({ items: z.array(item), nextCursor: z.string().min(1).optional() });
}

export const CommunityPublishingConfigResponseSchema = response(z.strictObject({
  communityId: z.string().min(1),
  revision,
  config: z.strictObject(config),
}));
export const PublicCommunityPublishingPostResponseSchema = response(PublicCommunityPublishingPostSchema);
export const PublicCommunityPublishingPostsResponseSchema = response(page(PublicCommunityPublishingPostSchema));
export const MemberCommunityPublishingPostResponseSchema = response(MemberCommunityPublishingPostSchema);
export const MemberCommunityPublishingPostsResponseSchema = response(page(MemberCommunityPublishingPostSchema));
export const AuthorizedCommunityPublishingPostResponseSchema = response(AuthorizedCommunityPublishingPostSchema);
export const AuthorizedCommunityPublishingPostsResponseSchema = response(page(AuthorizedCommunityPublishingPostSchema));
export const CommunityPublishingConflictResponseSchema = z.strictObject({
  success: z.literal(false),
  code: z.enum(["COMMUNITY_PUBLISHING_STALE_REVISION", "COMMUNITY_PUBLISHING_CONFLICT"]),
  message: z.string(),
});

export type CommunityPostVisibility = z.infer<typeof CommunityPostVisibilitySchema>;
export type CommunityPublicPublishingPermission = z.infer<typeof CommunityPublicPublishingPermissionSchema>;
export type CommunityPostApprovalPolicy = z.infer<typeof CommunityPostApprovalPolicySchema>;
export type CommunityPostApprovalStatus = z.infer<typeof CommunityPostApprovalStatusSchema>;
export type CommunityPostModerationStatus = z.infer<typeof CommunityPostModerationStatusSchema>;
export type CommunityPublishingConfig = z.input<typeof CommunityPublishingConfigSchema>;
export type ParsedCommunityPublishingConfig = z.output<typeof CommunityPublishingConfigSchema>;
export type UpdateCommunityPublishingConfigRequest = z.infer<typeof UpdateCommunityPublishingConfigRequestSchema>;
export type CreateCommunityPublishingPostRequest = z.input<typeof CreateCommunityPublishingPostRequestSchema>;
export type ParsedCreateCommunityPublishingPostRequest = z.output<typeof CreateCommunityPublishingPostRequestSchema>;
export type UpdateCommunityPublishingPostRequest = z.infer<typeof UpdateCommunityPublishingPostRequestSchema>;
export type ChangeCommunityPostVisibilityRequest = z.infer<typeof ChangeCommunityPostVisibilityRequestSchema>;
export type RestrictCommunityPostVisibilityRequest = z.infer<typeof RestrictCommunityPostVisibilityRequestSchema>;
export type ReviewCommunityPublishingPostRequest = z.infer<typeof ReviewCommunityPublishingPostRequestSchema>;
export type ModerateCommunityPublishingPostRequest = z.infer<typeof ModerateCommunityPublishingPostRequestSchema>;
export type PublicCommunityPublishingPost = z.infer<typeof PublicCommunityPublishingPostSchema>;
export type MemberCommunityPublishingPost = z.infer<typeof MemberCommunityPublishingPostSchema>;
export type AuthorizedCommunityPublishingPost = z.infer<typeof AuthorizedCommunityPublishingPostSchema>;
export type CommunityPublishingConfigResponse = z.infer<typeof CommunityPublishingConfigResponseSchema>;
export type PublicCommunityPublishingPostResponse = z.infer<typeof PublicCommunityPublishingPostResponseSchema>;
export type PublicCommunityPublishingPostsResponse = z.infer<typeof PublicCommunityPublishingPostsResponseSchema>;
export type MemberCommunityPublishingPostResponse = z.infer<typeof MemberCommunityPublishingPostResponseSchema>;
export type MemberCommunityPublishingPostsResponse = z.infer<typeof MemberCommunityPublishingPostsResponseSchema>;
export type AuthorizedCommunityPublishingPostResponse = z.infer<typeof AuthorizedCommunityPublishingPostResponseSchema>;
export type AuthorizedCommunityPublishingPostsResponse = z.infer<typeof AuthorizedCommunityPublishingPostsResponseSchema>;
export type CommunityPublishingConflictResponse = z.infer<typeof CommunityPublishingConflictResponseSchema>;
