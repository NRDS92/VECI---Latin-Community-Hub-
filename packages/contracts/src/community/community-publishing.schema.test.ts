import { describe, expect, it } from "vitest";
import {
  AuthorizedCommunityPublishingPostResponseSchema,
  AuthorizedCommunityPublishingPostSchema,
  ChangeCommunityPostVisibilityRequestSchema,
  CommunityPostSchema,
  CommunityPublishingConfigResponseSchema,
  CommunityPublishingConfigSchema,
  CreateCommunityPostSchema,
  CreateCommunityPublishingPostRequestSchema,
  MemberCommunityPublishingPostsResponseSchema,
  MemberCommunityPublishingPostSchema,
  ModerateCommunityPublishingPostRequestSchema,
  PublicCommunityPublishingPostResponseSchema,
  PublicCommunityPublishingPostsResponseSchema,
  PublicCommunityPublishingPostSchema,
  RestrictCommunityPostVisibilityRequestSchema,
  ReviewCommunityPublishingPostRequestSchema,
  UpdateCommunityPostSchema,
  UpdateCommunityPublishingConfigRequestSchema,
  UpdateCommunityPublishingPostRequestSchema,
} from "../index.js";

const time = "2026-01-01T10:00:00Z";
const publicFields = {
  id: "p1", communityId: "c1", type: "post", text: "Concert tonight", images: [], createdAt: time,
};
const wall = { ...publicFields, authorId: "u1", author: { id: "u1", name: "Author" }, updatedAt: time };
const member = { ...wall, visibility: "internal", effectiveVisibility: "internal", approvalStatus: "not_required", revision: 1 };
const authorized = {
  ...member, moderationStatus: "active", visibilityRestricted: false, publicationRevision: 1,
};
const published = { ...publicFields, visibility: "public" };
const success = <T>(data: T) => ({ success: true, data });

describe("publishing preferences and write requests", () => {
  it("defaults historical configuration to active Members and direct publishing", () => {
    expect(CommunityPublishingConfigSchema.parse({})).toEqual({
      publicPublishingPermission: "active_members", approvalPolicy: "direct",
    });
    expect(CommunityPublishingConfigResponseSchema.safeParse(success({
      communityId: "c1", revision: 0, config: {},
    })).success).toBe(false);
  });

  it("changes either policy independently without supplying a requeue action", () => {
    const permissions = { expectedRevision: 4, publicPublishingPermission: "admins_and_owners" };
    const priorApproval = { expectedRevision: 4, approvalPolicy: "prior_approval" };
    expect(UpdateCommunityPublishingConfigRequestSchema.parse(permissions)).toEqual(permissions);
    expect(UpdateCommunityPublishingConfigRequestSchema.parse(priorApproval)).toEqual(priorApproval);
    expect(UpdateCommunityPublishingConfigRequestSchema.safeParse({ ...priorApproval, requeue: true }).success).toBe(false);
    expect(UpdateCommunityPublishingConfigRequestSchema.safeParse({ expectedRevision: 4 }).success).toBe(false);
    expect(UpdateCommunityPublishingConfigRequestSchema.safeParse({ approvalPolicy: "prior_approval" }).success).toBe(false);
  });

  it("defaults a new post to internal and accepts an author's explicit public request", () => {
    expect(CreateCommunityPublishingPostRequestSchema.parse({ text: "Concert tonight" })).toEqual({
      type: "post", images: [], text: "Concert tonight", visibility: "internal",
    });
    expect(CreateCommunityPublishingPostRequestSchema.parse({ text: "Concert tonight", visibility: "public" }).visibility).toBe("public");
  });

  it.each([{ actorId: "u2" }, { approvalStatus: "approved" }, { moderationStatus: "active" },
    { effectiveVisibility: "public" }, { visibilityRestricted: false }])("rejects server-owned create field %j", (field) => {
    expect(CreateCommunityPublishingPostRequestSchema.safeParse({ text: "Test", ...field }).success).toBe(false);
  });

  it("allows an author to narrow visibility and edit in the same revision-checked command", () => {
    const patch = { expectedRevision: 1, text: "Edited", visibility: "internal" };
    expect(UpdateCommunityPublishingPostRequestSchema.parse(patch)).toEqual(patch);
    expect(UpdateCommunityPublishingPostRequestSchema.safeParse({ expectedRevision: 1 }).success).toBe(false);
    expect(UpdateCommunityPublishingPostRequestSchema.safeParse({ expectedRevision: 1, approvalStatus: "approved" }).success).toBe(false);
  });

  it.each(["internal", "public"])("represents an author selecting %s", (visibility) => {
    expect(ChangeCommunityPostVisibilityRequestSchema.parse({ expectedRevision: 0, visibility }))
      .toEqual({ expectedRevision: 0, visibility });
    expect(ChangeCommunityPostVisibilityRequestSchema.safeParse({ expectedRevision: -1, visibility }).success).toBe(false);
  });

  it("only lets the manager restriction command request tightening", () => {
    expect(RestrictCommunityPostVisibilityRequestSchema.parse({ expectedRevision: 2 })).toEqual({ expectedRevision: 2 });
    expect(RestrictCommunityPostVisibilityRequestSchema.safeParse({
      expectedRevision: 2, visibility: "public",
    }).success).toBe(false);
  });

  it("uses separate Community review and moderation actions", () => {
    expect(ReviewCommunityPublishingPostRequestSchema.parse({ expectedRevision: 3, decision: "approve" }).decision).toBe("approve");
    expect(ReviewCommunityPublishingPostRequestSchema.parse({ expectedRevision: 3, decision: "reject" }).decision).toBe("reject");
    expect(ModerateCommunityPublishingPostRequestSchema.parse({ expectedRevision: 3, status: "hidden" }).status).toBe("hidden");
    expect(ModerateCommunityPublishingPostRequestSchema.parse({ expectedRevision: 3, status: "removed" }).status).toBe("removed");
    expect(ModerateCommunityPublishingPostRequestSchema.safeParse({ expectedRevision: 3, status: "active" }).success).toBe(false);
    expect(ReviewCommunityPublishingPostRequestSchema.safeParse({ expectedRevision: 3, decision: "hide" }).success).toBe(false);
  });
});

describe("public, member and authorized projections", () => {
  it("accepts only the public projection on public list and detail", () => {
    expect(PublicCommunityPublishingPostResponseSchema.parse(success(published))).toEqual(success(published));
    expect(PublicCommunityPublishingPostsResponseSchema.parse(success({ items: [published], nextCursor: "next" })))
      .toEqual(success({ items: [published], nextCursor: "next" }));
    expect(PublicCommunityPublishingPostSchema.safeParse(publicFields).success).toBe(false);
    expect(PublicCommunityPublishingPostSchema.safeParse({ ...published, visibility: "internal" }).success).toBe(false);
    expect(PublicCommunityPublishingPostsResponseSchema.safeParse(success({ items: [published, member] })).success).toBe(false);
  });

  it.each([
    { title: "Hidden title" }, { metadata: { internal: true } }, { updatedAt: time },
    { author: wall.author }, { authorId: wall.authorId }, { approvalStatus: "approved" },
    { visibilityRestricted: false }, { moderationStatus: "active" }, { moderationReason: "private" },
    { comments: [] }, { revision: 1 }, { approvedPublicationRevision: 1 },
  ])("rejects metadata and private public field %j", (field) => {
    expect(PublicCommunityPublishingPostSchema.safeParse({ ...published, ...field }).success).toBe(false);
  });

  it("keeps historical wall records strict and maps them only with explicit internal visibility", () => {
    expect(CommunityPostSchema.parse(wall)).toEqual(wall);
    expect(MemberCommunityPublishingPostSchema.safeParse(wall).success).toBe(false);
    expect(MemberCommunityPublishingPostsResponseSchema.parse(success({ items: [member] }))).toEqual(success({ items: [member] }));
    expect(CommunityPostSchema.safeParse({ ...wall, visibility: "internal" }).success).toBe(false);
    expect(CreateCommunityPostSchema.safeParse({ text: "Legacy", visibility: "public" }).success).toBe(false);
    expect(UpdateCommunityPostSchema.safeParse({ text: "Legacy", approvalStatus: "approved" }).success).toBe(false);
  });

  it.each(["pending", "rejected"])("keeps %s approval in the authorized projection", (approvalStatus) => {
    const post = { ...authorized, visibility: "public", approvalStatus };
    expect(AuthorizedCommunityPublishingPostResponseSchema.parse(success(post))).toEqual(success(post));
    expect(MemberCommunityPublishingPostSchema.safeParse({ ...member, approvalStatus }).success).toBe(false);
    expect(AuthorizedCommunityPublishingPostSchema.safeParse({ ...post, effectiveVisibility: "public" }).success).toBe(false);
  });

  it("keeps a manager's direct-publishing exemption separate from moderation and visibility restrictions", () => {
    const direct = { ...authorized, visibility: "public", effectiveVisibility: "public" };
    expect(AuthorizedCommunityPublishingPostSchema.parse(direct)).toEqual(direct);
    expect(AuthorizedCommunityPublishingPostSchema.safeParse({ ...direct, moderationStatus: "hidden" }).success).toBe(false);
    expect(AuthorizedCommunityPublishingPostSchema.safeParse({ ...direct, moderationStatus: "removed" }).success).toBe(false);
    expect(AuthorizedCommunityPublishingPostSchema.safeParse({ ...direct, visibilityRestricted: true }).success).toBe(false);
    expect(AuthorizedCommunityPublishingPostSchema.parse({
      ...authorized, visibilityRestricted: true, moderationStatus: "hidden",
    }).effectiveVisibility).toBe("internal");
  });

  it("rejects a stale approval on changed content or expanded visibility", () => {
    const prior = {
      ...authorized, visibility: "public", effectiveVisibility: "public",
      approvalStatus: "approved", approvedPublicationRevision: 1,
    };
    expect(AuthorizedCommunityPublishingPostSchema.parse(prior)).toEqual(prior);
    expect(AuthorizedCommunityPublishingPostSchema.safeParse({
      ...prior, revision: 2, publicationRevision: 2, text: "Unreviewed edit",
    }).success).toBe(false);
    expect(AuthorizedCommunityPublishingPostSchema.safeParse({
      ...prior, revision: 2, publicationRevision: 2,
    }).success).toBe(false);
    expect(AuthorizedCommunityPublishingPostSchema.safeParse({
      ...prior, revision: 2, publicationRevision: 2, approvedPublicationRevision: 2,
    }).success).toBe(true);
    expect(AuthorizedCommunityPublishingPostSchema.safeParse({
      ...prior, revision: 2, visibility: "internal", effectiveVisibility: "internal",
    }).success).toBe(true);
  });

  it("represents policy activation independently of prior decisions or pending submissions", () => {
    expect(CommunityPublishingConfigSchema.parse({ approvalPolicy: "prior_approval" }).approvalPolicy).toBe("prior_approval");
    const approved = { ...authorized, approvalStatus: "approved", approvedPublicationRevision: 1 };
    expect(AuthorizedCommunityPublishingPostSchema.parse(approved)).toEqual(approved);
    expect(CommunityPublishingConfigSchema.parse({ approvalPolicy: "direct" }).approvalPolicy).toBe("direct");
    const pending = { ...authorized, approvalStatus: "pending" };
    expect(AuthorizedCommunityPublishingPostSchema.parse(pending)).toEqual(pending);
  });

  it("rejects contradictory internal and effective public visibility", () => {
    expect(MemberCommunityPublishingPostSchema.safeParse({ ...member, effectiveVisibility: "public" }).success).toBe(false);
    expect(AuthorizedCommunityPublishingPostSchema.safeParse({ ...authorized, effectiveVisibility: "public" }).success).toBe(false);
  });
});
