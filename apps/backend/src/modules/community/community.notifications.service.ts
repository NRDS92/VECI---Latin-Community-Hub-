import mongoose, { type PipelineStage } from "mongoose";
import { COMMUNITY_INTERACTION_NOTIFICATION_TYPES, CommunityInteractionNotificationPageSchema, CommunityInteractionNotificationQuerySchema } from "@ndrs92/contracts";
import { AppError } from "../../shared/errors/AppError";
import { withAccountTransaction } from "../users/active-account-lock";
import { Community, CommunityComment, CommunityMembership, CommunityNotification, CommunityPollVote, CommunityPost, CommunityPostLike } from "./community.models";

type Id = mongoose.Types.ObjectId;
type Kind = typeof COMMUNITY_INTERACTION_NOTIFICATION_TYPES[number];

function objectId(id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new AppError("Invalid resource ID", 400, "INVALID_ID");
  return new mongoose.Types.ObjectId(id);
}
function upsert(userId: Id, type: Kind, communityId: Id, postId: Id, createdAt: Date, commentId?: Id) {
  const eventKey = `${type}:${commentId ?? postId}`;
  return { updateOne: {
    filter: { userId, eventKey },
    update: { $setOnInsert: { userId, eventKey, type, communityId, postId, commentId, createdAt, updatedAt: createdAt } },
    upsert: true, timestamps: false as const,
  } };
}

export async function safelyNotify(action: () => Promise<unknown>) {
  try {
    await action();
  } catch (error) {
    console.error("Community interaction notification failed", error instanceof Error ? error.name : "UnknownError");
  }
}

export async function notifyPostAuthor(type: "post_comment" | "post_likes", communityId: Id, postId: Id, actor: Id, commentId?: Id) {
  const post = await CommunityPost.findOne({ _id: postId, communityId, status: "active", authorId: { $ne: actor } }).select("authorId").lean();
  if (!post?.authorId) return;
  await storeForMember(post.authorId, type, communityId, postId, commentId);
}

async function storeForMember(userId: Id, type: Kind, communityId: Id, postId: Id, commentId?: Id) {
  await withAccountTransaction(String(userId), async session => {
    if (!await CommunityMembership.exists({ communityId, userId, status: "active" }).session(session)) return;
    if (!await CommunityPost.exists({ _id: postId, communityId, status: "active" }).session(session)) return;
    await CommunityNotification.bulkWrite([upsert(userId, type, communityId, postId, new Date(), commentId)], { session });
  });
}

function communityAccess(userId: Id): PipelineStage[] {
  return [
    { $lookup: { from: Community.collection.name, localField: "communityId", foreignField: "_id",
      pipeline: [{ $match: { status: "active", "moderation.status": "APPROVED", owner: { $ne: null }, lifecycleState: { $ne: "closed" } } },
        { $project: { slug: 1 } }], as: "community" } },
    { $unwind: "$community" },
    { $lookup: { from: CommunityMembership.collection.name, localField: "communityId", foreignField: "communityId",
      pipeline: [{ $match: { userId, status: "active" } }, { $project: { _id: 1 } }, { $limit: 1 }], as: "membership" } },
    { $match: { "membership.0": { $exists: true } } },
  ];
}

// Inbox access reconciles poll creation and closure from persisted state. The existing
// unique event key and recipient account lock keep concurrent requests idempotent.
function withoutRecordedEvent(userId: Id, kind: "poll_created" | "poll_closed"): PipelineStage[] {
  return [
    { $set: { eventKey: { $concat: [kind + ":", { $toString: "$postId" }] } } },
    { $lookup: { from: CommunityNotification.collection.name, localField: "eventKey", foreignField: "eventKey",
      pipeline: [{ $match: { userId } }, { $project: { _id: 1 } }, { $limit: 1 }], as: "existing" } },
    { $match: { "existing.0": { $exists: false } } },
  ];
}

async function reconcilePollNotifications(userId: Id) {
  const now = new Date();
  const opened = await CommunityMembership.aggregate<{ postId: Id; communityId: Id; createdAt: Date }>([
    { $match: { userId, status: "active" } },
    ...communityAccess(userId),
    { $lookup: { from: CommunityPost.collection.name, localField: "communityId", foreignField: "communityId",
      let: { joinedAt: { $ifNull: ["$joinedAt", "$createdAt"] } },
      pipeline: [{ $match: { status: "active", notifyPollCreated: true, authorId: { $ne: userId },
        $expr: { $gte: ["$createdAt", "$$joinedAt"] } } },
        { $project: { createdAt: 1 } }], as: "newPolls" } },
    { $unwind: "$newPolls" },
    { $set: { postId: "$newPolls._id", createdAt: "$newPolls.createdAt" } },
    ...withoutRecordedEvent(userId, "poll_created"),
    { $sort: { createdAt: -1, postId: -1 } },
    { $limit: 100 },
    { $project: { postId: 1, communityId: 1, createdAt: 1 } },
  ]);
  const eligible = await CommunityPollVote.aggregate<{ postId: Id; communityId: Id; closedAt: Date }>([
    { $match: { userId } },
    { $lookup: { from: CommunityPost.collection.name, localField: "postId", foreignField: "_id",
      pipeline: [{ $match: { status: "active", pollClosedBy: { $ne: userId }, pollOptions: { $exists: true },
        $or: [{ pollClosedAt: { $lte: now } }, { pollClosesAt: { $lte: now } }] } }], as: "post" } },
    { $unwind: "$post" },
    { $set: { communityId: "$post.communityId", closedAt: { $ifNull: ["$post.pollClosedAt", "$post.pollClosesAt"] } } },
    ...communityAccess(userId),
    ...withoutRecordedEvent(userId, "poll_closed"),
    { $sort: { closedAt: -1, postId: -1 } },
    { $limit: 100 },
    { $project: { postId: 1, communityId: 1, closedAt: 1 } },
  ]);
  const writes = [
    ...opened.map(row => upsert(userId, "poll_created", row.communityId, row.postId, row.createdAt)),
    ...eligible.map(row => upsert(userId, "poll_closed", row.communityId, row.postId, row.closedAt)),
  ];
  if (!writes.length) return;
  await withAccountTransaction(String(userId), session => CommunityNotification.bulkWrite(writes, { session }));
}

function visibleNotifications(userId: Id, filter: Record<string, unknown> = {}): PipelineStage[] {
  return [
    { $match: { userId, type: { $in: COMMUNITY_INTERACTION_NOTIFICATION_TYPES }, ...filter } },
    ...communityAccess(userId),
    { $lookup: { from: CommunityPost.collection.name, localField: "postId", foreignField: "_id", let: { communityId: "$communityId" },
      pipeline: [{ $match: { status: "active", $expr: { $eq: ["$communityId", "$$communityId"] } } },
        { $project: { _id: 1 } }], as: "post" } },
    { $match: { "post.0": { $exists: true } } },
    { $lookup: { from: CommunityComment.collection.name, localField: "commentId", foreignField: "_id", let: { postId: "$postId" },
      pipeline: [{ $match: { status: "active", $expr: { $eq: ["$postId", "$$postId"] } } }, { $project: { _id: 1 } }], as: "comment" } },
    { $match: { $or: [{ type: { $ne: "post_comment" } }, { "comment.0": { $exists: true } }] } },
    { $lookup: { from: CommunityPostLike.collection.name, localField: "postId", foreignField: "postId", let: { notificationType: "$type" },
      pipeline: [{ $match: { userId: { $ne: userId }, $expr: { $eq: ["$$notificationType", "post_likes"] } } },
        { $count: "count" }], as: "likes" } },
    { $match: { $or: [{ type: { $ne: "post_likes" } }, { "likes.0": { $exists: true } }] } },
  ];
}

function seek(cursor?: string): PipelineStage.Match[] {
  if (!cursor) return [];
  const [stamp, id, extra] = cursor.split("|");
  const createdAt = new Date(stamp);
  if (!id || extra !== undefined || !/^[a-f0-9]{24}$/.test(id) || !Number.isFinite(createdAt.getTime())) {
    throw new AppError("Invalid notification cursor", 400, "INVALID_CURSOR");
  }
  return [{ $match: { $or: [{ createdAt: { $lt: createdAt } }, { createdAt, _id: { $lt: objectId(id) } }] } }];
}

type NotificationRow = { _id: Id; type: Kind; postId: Id; community: { slug: string }; createdAt: Date; readAt?: Date; likes: { count: number }[] };
const newest = { createdAt: -1, _id: -1 } as const;

export async function listInteractions(actor: string, input: unknown) {
  const userId = objectId(actor);
  const { filter, cursor, limit } = CommunityInteractionNotificationQuerySchema.parse(input);
  const pageSeek = seek(cursor);
  await safelyNotify(() => reconcilePollNotifications(userId));
  const [page] = await CommunityNotification.aggregate<{ items: NotificationRow[]; unread: { count: number }[] }>([
    ...visibleNotifications(userId),
    { $facet: {
      items: [...(filter === "unread" ? [{ $match: { readAt: null } }] : []), ...pageSeek, { $sort: newest }, { $limit: limit + 1 },
        { $project: { type: 1, postId: 1, "community.slug": 1, createdAt: 1, readAt: 1, likes: 1 } }],
      unread: [{ $match: { readAt: null } }, { $count: "count" }],
    } },
  ]);
  const items = page.items.slice(0, limit).map(row => ({
    id: String(row._id), type: row.type, communitySlug: row.community.slug, postId: String(row.postId),
    count: row.likes[0]?.count, createdAt: row.createdAt.toISOString(), readAt: row.readAt?.toISOString(),
  }));
  const last = items.at(-1);
  return CommunityInteractionNotificationPageSchema.parse({
    items, unreadCount: page.unread[0]?.count ?? 0,
    nextCursor: page.items.length > limit && last ? `${last.createdAt}|${last.id}` : undefined,
  });
}

export async function markInteractionRead(actor: string, id: string) {
  const userId = objectId(actor);
  const _id = objectId(id);
  const [notification] = await CommunityNotification.aggregate(visibleNotifications(userId, { _id }));
  if (!notification) throw new AppError("Notification is unavailable", 404, "NOT_FOUND");
  await CommunityNotification.updateOne({ _id, userId, readAt: null }, { $set: { readAt: new Date() } });
}

export async function markAllInteractionsRead(actor: string) {
  const userId = objectId(actor);
  await safelyNotify(() => reconcilePollNotifications(userId));
  const now = new Date();
  const cursor = CommunityNotification.aggregate<{ _id: Id }>([
    ...visibleNotifications(userId, { readAt: null, createdAt: { $lte: now } }), { $project: { _id: 1 } },
  ]).cursor({ batchSize: 100 });
  await cursor.eachAsync(async batch => {
    await CommunityNotification.updateMany({ _id: { $in: batch.map(row => row._id) }, userId, readAt: null }, { $set: { readAt: now } });
  }, { batchSize: 100 });
}
