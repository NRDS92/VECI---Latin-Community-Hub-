import { expect, it } from "vitest";
import { CommunityNotificationSchema } from "./community.schema.js";
import { CommunityInteractionNotificationSchema } from "./community-interaction-notification.schema.js";

it("requires a grouped count on likes and preserves the strict legacy notification enum", () => {
  const interaction = { id: "a".repeat(24), postId: "b".repeat(24), communitySlug: "club", type: "post_likes",
    count: 2, createdAt: "2026-01-01T00:00:00Z" };
  expect(CommunityInteractionNotificationSchema.parse(interaction)).toEqual(interaction);
  expect(CommunityInteractionNotificationSchema.safeParse({ ...interaction, count: undefined }).success).toBe(false);
  expect(CommunityInteractionNotificationSchema.safeParse({ ...interaction, recipientId: "member" }).success).toBe(false);
  const legacy = { id: "notice", userId: "member", communityId: "club", eventKey: "test", createdAt: interaction.createdAt };
  expect(CommunityNotificationSchema.safeParse({ ...legacy, type: "announcement" }).success).toBe(true);
  expect(CommunityNotificationSchema.safeParse({ ...legacy, type: "post_likes" }).success).toBe(false);
});
