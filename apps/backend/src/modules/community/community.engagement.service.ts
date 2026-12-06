import mongoose from "mongoose";
import {
  COMMUNITY_PIN_LIMIT, CommunityPollSchema, CommunityPollVoteSchema, CreateCommunityPollSchema,
} from "@ndrs92/contracts";
import { AppError } from "../../shared/errors/AppError";
import { withAccountTransaction } from "../users/active-account-lock";
import { CommunityPollVote, CommunityPost, type ICommunityPost } from "./community.models";
import { requireMembership } from "./community.service";

type Id = mongoose.Types.ObjectId;
type PollPost = Pick<ICommunityPost, "_id" | "pollOptions" | "pollClosesAt" | "pollClosedAt">;

function objectId(id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new AppError("Invalid resource ID", 400, "INVALID_ID");
  return new mongoose.Types.ObjectId(id);
}

async function requireWallManager(communityId: string, actor: string, session: mongoose.ClientSession) {
  const membership = await requireMembership(communityId, actor, session);
  if (membership.role !== "owner" && membership.role !== "admin") {
    throw new AppError("Community management permission required", 403, "FORBIDDEN");
  }
}

function activePost(communityId: string, postId: string) {
  return { communityId: objectId(communityId), _id: objectId(postId), status: "active" as const };
}

function isClosed(post: PollPost, now: number) {
  return Boolean(post.pollClosedAt || (post.pollClosesAt && post.pollClosesAt.getTime() <= now));
}

export async function pollViews(posts: PollPost[], actor: Id, now: number, session?: mongoose.ClientSession) {
  const polls = posts.filter(post => post.pollOptions?.length);
  if (!polls.length) return {};
  const rows = await CommunityPollVote.aggregate<{ _id: { postId: Id; option: number }; count: number; mine: number }>([
    { $match: { postId: { $in: polls.map(post => post._id) } } },
    { $group: {
      _id: { postId: "$postId", option: "$option" },
      count: { $sum: 1 },
      mine: { $max: { $cond: [{ $eq: ["$userId", actor] }, 1, 0] } },
    } },
  ]).session(session ?? null);
  const byPost = new Map<string, typeof rows>();
  for (const row of rows) {
    const id = String(row._id.postId);
    const group = byPost.get(id) ?? [];
    group.push(row);
    byPost.set(id, group);
  }
  return Object.fromEntries(polls.map(post => {
    const options = post.pollOptions!;
    const closed = isClosed(post, now);
    const votes = byPost.get(String(post._id)) ?? [];
    const myVote = votes.find(row => row.mine)?._id.option;
    const counts = Array<number>(options.length).fill(0);
    for (const row of votes) counts[row._id.option] = row.count;
    return [String(post._id), CommunityPollSchema.parse({
      options, closed, myVote, closesAt: post.pollClosesAt?.toISOString(),
      results: closed || myVote !== undefined ? counts : undefined,
    })];
  }));
}

export const setPublicationPin = (communityId: string, postId: string, actor: string, pinned: boolean) =>
  withAccountTransaction(actor, async session => {
    // All member writes lock the Community document. Competing pins retry before recounting.
    await requireWallManager(communityId, actor, session);
    const filter = activePost(communityId, postId);
    const post = await CommunityPost.findOne(filter).select("pinnedAt").session(session);
    if (!post) throw new AppError("Post not found", 404, "NOT_FOUND");
    if (Boolean(post.pinnedAt) === pinned) return;
    if (pinned && await CommunityPost.countDocuments({
      communityId: filter.communityId, status: "active", pinnedAt: { $exists: true },
    }).session(session) >= COMMUNITY_PIN_LIMIT) {
      throw new AppError("A Community can pin up to three publications", 409, "PIN_LIMIT_REACHED");
    }
    await CommunityPost.updateOne(filter, pinned ? { $set: { pinnedAt: new Date() } } : { $unset: { pinnedAt: 1 } }, { session, timestamps: false });
  });

export const createPoll = (communityId: string, actor: string, input: unknown) =>
  withAccountTransaction(actor, async session => {
    const data = CreateCommunityPollSchema.parse(input);
    await requireWallManager(communityId, actor, session);
    const closesAt = data.closesAt ? new Date(data.closesAt) : undefined;
    if (closesAt && closesAt.getTime() <= Date.now()) {
      throw new AppError("Poll deadline must be in the future", 400, "INVALID_POLL_DEADLINE");
    }
    const [post] = await CommunityPost.create([{
      communityId: objectId(communityId), authorId: objectId(actor), type: "post", text: data.question,
      pollOptions: data.options, pollClosesAt: closesAt, status: "active", notifyPollCreated: true,
    }], { session });
    return { id: String(post._id) };
  });

async function lockPoll(communityId: string, postId: string, session: mongoose.ClientSession) {
  const post = await CommunityPost.findOneAndUpdate(
    { ...activePost(communityId, postId), pollOptions: { $exists: true } },
    { $inc: { __v: 1 } }, { session, timestamps: false },
  );
  if (!post) throw new AppError("Poll not found", 404, "NOT_FOUND");
  return post;
}

export const voteInPoll = (communityId: string, postId: string, actor: string, input: unknown) =>
  withAccountTransaction(actor, async session => {
    const { option } = CommunityPollVoteSchema.parse(input);
    await requireMembership(communityId, actor, session);
    const post = await lockPoll(communityId, postId, session);
    const now = Date.now();
    if (isClosed(post, now)) throw new AppError("Poll is closed", 409, "POLL_CLOSED");
    if (option >= post.pollOptions!.length) throw new AppError("Invalid poll option", 400, "INVALID_POLL_OPTION");
    const userId = objectId(actor);
    await CommunityPollVote.updateOne(
      { _id: `${post._id}:${userId}` },
      { $setOnInsert: { postId: post._id, userId }, $set: { option } },
      { session, upsert: true },
    );
    return (await pollViews([post], userId, now, session))[postId.toLowerCase()];
  });

export const closePoll = (communityId: string, postId: string, actor: string) =>
  withAccountTransaction(actor, async session => {
    await requireWallManager(communityId, actor, session);
    const post = await lockPoll(communityId, postId, session);
    const now = Date.now();
    if (!isClosed(post, now)) {
      post.pollClosedAt = new Date(now);
      post.pollClosedBy = objectId(actor);
      await post.save({ session, timestamps: false });
    }
    return (await pollViews([post], objectId(actor), now, session))[postId.toLowerCase()];
  });
