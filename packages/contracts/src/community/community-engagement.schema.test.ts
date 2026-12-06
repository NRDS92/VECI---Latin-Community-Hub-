import { describe, expect, it } from "vitest";
import { CommunityPollSchema, CreateCommunityPollSchema } from "./community-engagement.schema.js";

describe("Community poll transport", () => {
  it("accepts 2–10 distinct options and rejects unrelated publishing fields", () => {
    const input = { question: "When?", options: ["Monday", "Friday"] };
    expect(CreateCommunityPollSchema.parse(input)).toEqual(input);
    expect(CreateCommunityPollSchema.safeParse({ ...input, options: ["Monday", " monday "] }).success).toBe(false);
    expect(CreateCommunityPollSchema.safeParse({ ...input, options: Array.from({ length: 11 }, (_, i) => String(i)) }).success).toBe(false);
    expect(CreateCommunityPollSchema.safeParse({ ...input, visibility: "public" }).success).toBe(false);
  });

  it("rejects leaked voter identities and results before voting or closure", () => {
    const poll = { options: ["Monday", "Friday"], closed: false };
    expect(CommunityPollSchema.safeParse({ ...poll, results: [1, 0] }).success).toBe(false);
    expect(CommunityPollSchema.safeParse({ ...poll, myVote: 0, results: [1, 0], voters: ["member"] }).success).toBe(false);
    expect(CommunityPollSchema.safeParse({ ...poll, myVote: 0, results: [1, 0] }).success).toBe(true);
    expect(CommunityPollSchema.safeParse({ ...poll, closed: true, results: [1, 0] }).success).toBe(true);
  });
});
