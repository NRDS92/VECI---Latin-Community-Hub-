import { z } from "zod";
import { CommunityPostSchema } from "./community.schema.js";

export const COMMUNITY_PIN_LIMIT = 3;
export const CreateCommunityPollSchema = z.strictObject({
  question: z.string().trim().min(1).max(500),
  options: z.array(z.string().trim().min(1).max(160)).min(2).max(10)
    .refine(options => new Set(options.map(option => option.toLowerCase())).size === options.length, "Options must be distinct"),
  closesAt: z.iso.datetime({ offset: true }).optional(),
});
export const CommunityPollVoteSchema = z.strictObject({ option: z.number().int().min(0).max(9) });
export const CommunityPollSchema = z.strictObject({
  options: z.array(z.string()).min(2).max(10),
  closesAt: z.iso.datetime().optional(),
  closed: z.boolean(),
  myVote: z.number().int().min(0).max(9).optional(),
  results: z.array(z.number().int().nonnegative()).min(2).max(10).optional(),
}).refine(poll => {
  const validVote = poll.myVote === undefined || poll.myVote < poll.options.length;
  const canSeeResults = poll.closed || poll.myVote !== undefined;
  return validVote && (canSeeResults ? poll.results?.length === poll.options.length : poll.results === undefined);
}, "Poll results require a vote or closure and must match its options");

export const CommunityEngagementPageSchema = z.strictObject({
  items: CommunityPostSchema.array(),
  pinned: CommunityPostSchema.array().max(COMMUNITY_PIN_LIMIT),
  polls: z.record(z.string(), CommunityPollSchema),
  reactions: z.record(z.string(), z.strictObject({ count: z.number().int().nonnegative(), liked: z.boolean() })),
  nextCursor: z.string().optional(),
});

export type CreateCommunityPoll = z.input<typeof CreateCommunityPollSchema>;
export type CommunityPoll = z.infer<typeof CommunityPollSchema>;
