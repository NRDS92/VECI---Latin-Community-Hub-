import { z } from "zod";

export const COMMUNITY_INTERACTION_NOTIFICATION_TYPES = ["post_comment", "post_likes", "poll_created", "poll_closed"] as const;
const id = z.string().regex(/^[a-f0-9]{24}$/);
export const CommunityInteractionNotificationSchema = z.strictObject({
  id,
  type: z.enum(COMMUNITY_INTERACTION_NOTIFICATION_TYPES),
  communitySlug: z.string().min(1),
  postId: id,
  count: z.number().int().positive().optional(),
  createdAt: z.iso.datetime(),
  readAt: z.iso.datetime().optional(),
}).refine(row => (row.count !== undefined) === (row.type === "post_likes"));

export const CommunityInteractionNotificationQuerySchema = z.strictObject({
  filter: z.enum(["all", "unread"]).default("all"),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().max(80).optional(),
});

export const CommunityInteractionNotificationPageSchema = z.strictObject({
  items: CommunityInteractionNotificationSchema.array(),
  unreadCount: z.number().int().nonnegative(),
  nextCursor: z.string().optional(),
});
export type CommunityInteractionNotification = z.infer<typeof CommunityInteractionNotificationSchema>;
