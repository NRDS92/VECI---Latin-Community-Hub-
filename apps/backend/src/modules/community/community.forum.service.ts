import { tryLockActiveAccount, withAccountTransaction } from "../users/active-account-lock";
import mongoose from "mongoose";
import { notifyPostAuthor, safelyNotify } from "./community.notifications.service";
import { COMMUNITY_PIN_LIMIT, CommunityEngagementPageSchema } from "@ndrs92/contracts";
import { pollViews } from "./community.engagement.service";
import { CommunityCommentSchema, CommunityContentReportSchema, CommunityNotificationSchema, CommunityPostSchema, CreateCommunityCommentSchema, CreateCommunityContentReportSchema, CreateCommunityPostSchema, UpdateCommunityPostSchema } from "@ndrs92/contracts";
import { AppError } from "../../shared/errors/AppError";
import { CommunityComment, CommunityContentReport, CommunityMembership, CommunityNotification, CommunityPost, CommunityPostLike, LEGACY_COMMUNITY_NOTIFICATION_TYPES } from "./community.models";
import { requireManager, requireManagerForWrite, requireMembership } from "./community.service";

const objectId = (value: string, kind: string) => {
  if (!mongoose.Types.ObjectId.isValid(value)) throw new AppError(`Invalid ${kind} ID`, 400, "INVALID_ID");
  return new mongoose.Types.ObjectId(value);
};

const toAuthor = (populated: unknown, fallbackId: unknown) => {
  const value = populated as { _id?: unknown; name?: string; profileImage?: string } | null;
  if (!value || typeof value !== "object") return { id: String(fallbackId), name: "Community member" };
  return {
    id: String(value._id ?? fallbackId),
    name: value.name ?? "Community member",
    ...(value.profileImage ? { profileImage: value.profileImage } : {}),
  };
};

type PopulatedContentAuthor = { _id?: unknown; name?: string; profileImage?: string };
type ContentDocument = {
  _id: unknown; communityId: unknown; postId?: unknown; authorId: unknown; type?: "post" | "announcement";
  text: string; images?: string[]; createdAt: Date; updatedAt: Date;
};

const postDto = (post: ContentDocument) => CommunityPostSchema.parse({
  id: String(post._id), communityId: String(post.communityId), authorId: String((post.authorId as PopulatedContentAuthor)?._id ?? post.authorId),
  author: toAuthor(post.authorId, (post.authorId as PopulatedContentAuthor)?._id ?? post.authorId), type: post.type, text: post.text,
  images: [], createdAt: post.createdAt.toISOString(), updatedAt: post.updatedAt.toISOString(),
});
const commentDto = (comment: ContentDocument) => CommunityCommentSchema.parse({
  id: String(comment._id), communityId: String(comment.communityId), postId: String(comment.postId),
  authorId: String((comment.authorId as PopulatedContentAuthor)?._id ?? comment.authorId), author: toAuthor(comment.authorId, (comment.authorId as PopulatedContentAuthor)?._id ?? comment.authorId),
  text: comment.text, createdAt: comment.createdAt.toISOString(), updatedAt: comment.updatedAt.toISOString(),
});

const fanOutNotifications = async (
  communityId: mongoose.Types.ObjectId,
  notification: { type: "event_published"; eventKey: string } |
    { type: "announcement"; eventKey: string; postId: mongoose.Types.ObjectId; authorId: mongoose.Types.ObjectId },
) => {
  const authorFilter = notification.type === "announcement" ? { userId: { $ne: notification.authorId } } : {};
  const recipients = await CommunityMembership.find({ communityId, status: "active", ...authorFilter }).select("userId").lean();
  const session = await mongoose.startSession();
  let failure: { error: unknown } | undefined;
  try {
    for (const { userId } of recipients) {
      try {
        await session.withTransaction(async () => {
          if (!await tryLockActiveAccount(userId, session)) return;
          if (notification.type === "announcement") {
            // Redaction writes the same post and removes its existing notifications.
            const post = await CommunityPost.updateOne(
              { _id: notification.postId, communityId, status: "active", type: "announcement", authorId: notification.authorId },
              { $inc: { __v: 1 } }, { session, timestamps: false },
            );
            if (!post.matchedCount) return;
          }
          const { type, eventKey } = notification;
          await CommunityNotification.updateOne(
            { userId, eventKey },
            { $setOnInsert: { userId, eventKey, communityId, type } },
            { upsert: true, session },
          );
        }, { timeoutMS: 15_000 });
      } catch (error) {
        // Keep the previous unordered batch behavior for independent recipients.
        failure ??= { error };
      }
    }
    if (failure) throw failure.error;
  } finally {
    await session.endSession();
  }
};

const postReactions = async (postIds: mongoose.Types.ObjectId[], actor: mongoose.Types.ObjectId, session?: mongoose.ClientSession) => {
  const rows = await CommunityPostLike.aggregate<{ _id: mongoose.Types.ObjectId; count: number; liked: number }>([
    { $match: { postId: { $in: postIds } } },
    { $group: { _id: "$postId", count: { $sum: 1 }, liked: { $max: { $cond: [{ $eq: ["$userId", actor] }, 1, 0] } } } },
  ]).session(session ?? null);
  const byPost = new Map(rows.map(row => [String(row._id), { count: row.count, liked: Boolean(row.liked) }]));
  return Object.fromEntries(postIds.map(id => [String(id), byPost.get(String(id)) ?? { count: 0, liked: false }]));
};

const lockActivePost = async (communityId: mongoose.Types.ObjectId, postId: mongoose.Types.ObjectId, session: mongoose.ClientSession) => {
  const result = await CommunityPost.updateOne(
    { _id: postId, communityId, status: "active" }, { $inc: { __v: 1 } }, { session, timestamps: false },
  );
  if (!result.matchedCount) throw new AppError("Post not found", 404, "NOT_FOUND");
};

export const setPostLike = async (communityId: string, postId: string, userId: string, liked: boolean) => {
  const { result, inserted } = await withAccountTransaction(userId, async (session) => {
    await requireMembership(communityId, userId, session);
    const post = objectId(postId, "post");
    const actor = objectId(userId, "user");
    await lockActivePost(objectId(communityId, "community"), post, session);
    const _id = `${post}:${actor}`;
    let inserted = false;
    if (liked) {
      const write = await CommunityPostLike.updateOne({ _id }, { $setOnInsert: { postId: post, userId: actor } }, { upsert: true, session });
      inserted = write.upsertedCount === 1;
    } else {
      await CommunityPostLike.deleteOne({ _id }, { session });
    }
    return { result: (await postReactions([post], actor, session))[String(post)]!, inserted };
  });
  if (inserted) await safelyNotify(() => notifyPostAuthor("post_likes", objectId(communityId, "community"), objectId(postId, "post"), objectId(userId, "user")));
  return result;
};

export const listCommunityPosts = async (communityId: string, userId: string, cursor?: string, limit = 20, view?: "wall" | "engagement", target?: string) => {
  await requireMembership(communityId, userId);
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
  const eligible = { communityId: objectId(communityId, "community"), status: "active" };
  const query: Record<string, unknown> = { ...eligible };
  const pinnedPosts = view === "engagement" && !target
    ? await CommunityPost.find({ ...eligible, pinnedAt: { $exists: true } })
      .sort({ pinnedAt: -1, _id: -1 }).limit(COMMUNITY_PIN_LIMIT).populate("authorId", "name profileImage")
    : [];
  if (view === "engagement") {
    query.pinnedAt = { $exists: false };
    query._id = { $nin: pinnedPosts.map(post => post._id) };
  } else query.pollOptions = { $exists: false };
  if (view === "engagement" && target) {
    delete query.pinnedAt;
    query._id = objectId(target, "post");
  }
  if (cursor && !target) {
    const before = await CommunityPost.findOne({ _id: objectId(cursor, "post"), communityId: objectId(communityId, "community") }).select("createdAt");
    if (!before) throw new AppError("Invalid feed cursor", 400, "INVALID_CURSOR");
    query.$or = [{ createdAt: { $lt: before.createdAt } }, { createdAt: before.createdAt, _id: { $lt: before._id } }];
  }
  const posts = await CommunityPost.find(query).sort({ createdAt: -1, _id: -1 }).limit(safeLimit + 1).populate("authorId", "name profileImage");
  if (target && !posts.length) throw new AppError("Publication is unavailable", 404, "NOT_FOUND");
  const hasMore = posts.length > safeLimit;
  const items = posts.slice(0, safeLimit).map((post) => postDto(post as unknown as ContentDocument));
  const page = { items, nextCursor: hasMore ? items.at(-1)?.id : undefined };
  if (!view) return page;
  const included = [...pinnedPosts, ...posts.slice(0, safeLimit)];
  const actor = objectId(userId, "user");
  const reactions = await postReactions(included.map(post => post._id), actor);
  if (view === "wall") return { ...page, reactions };
  return CommunityEngagementPageSchema.parse({
    ...page, reactions, pinned: pinnedPosts.map(post => postDto(post as unknown as ContentDocument)),
    polls: await pollViews(included, actor, Date.now()),
  });
};

export const createCommunityPost = async (communityId: string, userId: string, input: unknown) => {
  const data = CreateCommunityPostSchema.parse(input);
  if (data.images.length) throw new AppError("Community attachments are unavailable", 403, "COMMUNITY_MEDIA_UNAVAILABLE");
  const { post, response } = await withAccountTransaction(userId, async (session) => {
    const membership = await requireMembership(communityId, userId, session);
    if (data.type === "announcement" && !["owner", "admin"].includes(membership.role)) {
      throw new AppError("Only Community Owner/Admin can publish announcements", 403, "FORBIDDEN");
    }
    const [post] = await CommunityPost.create([{
      communityId: objectId(communityId, "community"), authorId: objectId(userId, "user"), ...data, status: "active",
    }], { session });
    await post.populate("authorId", "name profileImage");
    const response = postDto(post as unknown as ContentDocument);
    return { post: { _id: post._id, type: post.type, communityId: post.communityId, authorId: objectId(userId, "user") }, response };
  });
  if (post.type === "announcement") {
    try {
      await fanOutNotifications(post.communityId, {
        type: "announcement", eventKey: `announcement:${post._id}`, postId: post._id, authorId: post.authorId,
      });
    } catch (error) {
      console.error("Community announcement notification dispatch failed", error);
    }
  }
  return response;
};

export const updateCommunityPost = async (communityId: string, postId: string, userId: string, input: unknown) => withAccountTransaction(userId, async (session) => {
  const data = UpdateCommunityPostSchema.parse(input);
  if (data.images?.length) throw new AppError("Community attachments are unavailable", 403, "COMMUNITY_MEDIA_UNAVAILABLE");
  const membership = await requireMembership(communityId, userId, session);
  const post = await CommunityPost.findOne({ _id: objectId(postId, "post"), communityId: objectId(communityId, "community"), status: "active" }).session(session);
  if (!post) throw new AppError("Post not found", 404, "NOT_FOUND");
  if (String(post.authorId) !== userId && !["owner", "admin"].includes(membership.role)) throw new AppError("Cannot modify this post", 403, "FORBIDDEN");
  if ((post.type === "announcement" || data.type === "announcement") && !["owner", "admin"].includes(membership.role)) throw new AppError("Only Community Owner/Admin can publish announcements", 403, "FORBIDDEN");
  if (post.pollOptions) throw new AppError("Poll questions cannot be edited", 409, "POLL_IMMUTABLE");
  Object.assign(post, data);
  await post.save({ session });
  await post.populate("authorId", "name profileImage");
  return postDto(post as unknown as ContentDocument);
});

export const removeCommunityPost = async (communityId: string, postId: string, userId: string) => withAccountTransaction(userId, async (session) => {
  const membership = await requireMembership(communityId, userId, session);
  const post = await CommunityPost.findOne({ _id: objectId(postId, "post"), communityId: objectId(communityId, "community"), status: "active" }).session(session);
  if (!post) throw new AppError("Post not found", 404, "NOT_FOUND");
  if (String(post.authorId) !== userId && !["owner", "admin"].includes(membership.role)) throw new AppError("Cannot delete this post", 403, "FORBIDDEN");
  post.status = "removed";
  post.pinnedAt = undefined;
  await post.save({ session });
});

export const listPostComments = async (communityId: string, postId: string, userId: string, cursor?: string, limit = 50) => {
  await requireMembership(communityId, userId);
  const community = objectId(communityId, "community");
  const post = await CommunityPost.findOne({ _id: objectId(postId, "post"), communityId: community, status: "active" });
  if (!post) throw new AppError("Post not found", 404, "NOT_FOUND");
  const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
  const query: Record<string, unknown> = { communityId: community, postId: post._id, status: "active" };
  if (cursor) query._id = { $gt: objectId(cursor, "comment") };
  const comments = await CommunityComment.find(query).sort({ createdAt: 1, _id: 1 }).limit(safeLimit + 1).populate("authorId", "name profileImage");
  const hasMore = comments.length > safeLimit;
  const items = comments.slice(0, safeLimit).map((comment) => commentDto(comment as unknown as ContentDocument));
  return { items, nextCursor: hasMore ? items.at(-1)?.id : undefined };
};

export const createCommunityComment = async (communityId: string, postId: string, userId: string, input: unknown) => {
  const data = CreateCommunityCommentSchema.parse(input);
  const community = objectId(communityId, "community");
  const comment = await withAccountTransaction(userId, async (session) => {
    await requireMembership(communityId, userId, session);
    const post = objectId(postId, "post");
    await lockActivePost(community, post, session);
    const [comment] = await CommunityComment.create([{
      communityId: community, postId: post, authorId: objectId(userId, "user"), ...data, status: "active",
    }], { session });
    return comment;
  });
  const populated = await CommunityComment.findById(comment._id).populate("authorId", "name profileImage");
  await safelyNotify(() => notifyPostAuthor("post_comment", community, comment.postId, comment.authorId, comment._id));
  return commentDto(populated as unknown as ContentDocument);
};

export const reportCommunityContent = async (communityId: string, reporterId: string, input: unknown) => {
  const data = CreateCommunityContentReportSchema.parse(input);
  const community = objectId(communityId, "community");
  const report = await withAccountTransaction(reporterId, async (session) => {
    await requireMembership(communityId, reporterId, session);
    const filter = { _id: objectId(data.targetId, "content"), communityId: community, status: "active" as const };
    const update = { $inc: { __v: 1 } };
    const options = { session, timestamps: false };
    if (data.targetType === "comment") {
      const comment = await CommunityComment.findOne(filter).select("postId").session(session);
      if (!comment) throw new AppError("Content not found", 404, "NOT_FOUND");
      await lockActivePost(community, comment.postId, session);
    }
    const target = data.targetType === "post"
      ? await CommunityPost.updateOne(filter, update, options)
      : await CommunityComment.updateOne(filter, update, options);
    if (!target.matchedCount) throw new AppError("Content not found", 404, "NOT_FOUND");
    const report = await CommunityContentReport.findOneAndUpdate(
      { reporterId: objectId(reporterId, "user"), targetType: data.targetType, targetId: objectId(data.targetId, "content") },
      { $setOnInsert: { communityId: community, reporterId: objectId(reporterId, "user"), ...data, targetId: objectId(data.targetId, "content"), status: "pending" } },
      { upsert: true, new: true, session },
    );
    return report;
  });
  return CommunityContentReportSchema.parse({
    id: String(report!._id), communityId: String(report!.communityId), targetType: report!.targetType,
    targetId: String(report!.targetId), reason: report!.reason, status: report!.status,
    createdAt: report!.createdAt.toISOString(),
  });
};

export const listCommunityContentReports = async (communityId: string, actorId: string, wallView = false) => {
  const { community } = await requireManager(communityId, actorId);
  if (wallView) await requireMembership(communityId, actorId);
  const reports = await CommunityContentReport.find({ communityId: community._id, status: "pending" }).sort({ createdAt: 1 });
  const items = reports.map(reportDto);
  if (!wallView) return items;

  const filter = { communityId: community._id, status: "active" as const };
  const idsFor = (type: "post" | "comment") => reports.filter(report => report.targetType === type).map(report => report.targetId);
  const comments = await CommunityComment.find({ ...filter, _id: { $in: idsFor("comment") } }).select("text postId").lean();
  const posts = await CommunityPost.find({
    ...filter, _id: { $in: [...idsFor("post"), ...comments.map(comment => comment.postId)] },
  }).select("text").lean();
  const activePosts = new Map(posts.map(post => [String(post._id), post.text]));
  const activeComments = new Map(comments.filter(comment => activePosts.has(String(comment.postId)))
    .map(comment => [String(comment._id), comment.text]));
  const previews: Record<string, string> = {};
  for (const report of items) {
    const text = (report.targetType === "post" ? activePosts : activeComments).get(report.targetId);
    if (text !== undefined) previews[report.id] = text.slice(0, 1000);
  }
  return { items, previews };
};

export const resolveCommunityContentReport = async (communityId: string, reportId: string, actorId: string, status: "resolved" | "dismissed", resolutionNote?: string) =>
  withAccountTransaction(actorId, async (session) => {
    const community = await requireManagerForWrite(communityId, actorId, session);
    const report = await CommunityContentReport.findOneAndUpdate(
      { _id: objectId(reportId, "report"), communityId: community._id, status: "pending" },
      { $set: { status, resolvedBy: objectId(actorId, "user"), resolutionNote: resolutionNote?.slice(0, 1000) } },
      { returnDocument: "after", session },
    );
    if (!report) throw new AppError("Pending report not found", 404, "NOT_FOUND");
    return reportDto(report);
  });

export const moderateCommunityContent = async (communityId: string, targetType: "post" | "comment", targetId: string, actorId: string, status: "hidden" | "removed") =>
  withAccountTransaction(actorId, async (session) => {
    const community = await requireManagerForWrite(communityId, actorId, session);
    const filter = { _id: objectId(targetId, "content"), communityId: community._id, status: "active" as const };
    const content = targetType === "post"
      ? await CommunityPost.findOne(filter).session(session)
      : await CommunityComment.findOne(filter).session(session);
    if (!content) throw new AppError("Content not found", 404, "NOT_FOUND");
    content.status = status;
    if ("pinnedAt" in content) content.pinnedAt = undefined;
    await content.save({ session });
    return { id: String(content._id), status };
  });

const reportDto = (report: InstanceType<typeof CommunityContentReport>) => CommunityContentReportSchema.parse({
  id: String(report._id), communityId: String(report.communityId), targetType: report.targetType,
  targetId: String(report.targetId), reason: report.reason, status: report.status,
  createdAt: report.createdAt.toISOString(),
});
export const listPendingContentReports = async () => (await CommunityContentReport.find({ status: "pending" }).sort({ createdAt: 1 })).map(reportDto);

export const resolveContentReport = async (reportId: string, adminId: string, status: "resolved" | "dismissed", resolutionNote?: string) =>
  withAccountTransaction(adminId, async (session) => {
    const report = await CommunityContentReport.findOneAndUpdate(
      { _id: objectId(reportId, "report"), status: "pending" },
      { $set: { status, resolvedBy: objectId(adminId, "admin"), resolutionNote: resolutionNote?.slice(0, 1000) } },
      { returnDocument: "after", session },
    );
    if (!report) throw new AppError("Pending report not found", 404, "NOT_FOUND");
    return reportDto(report);
  });

const notificationDto = (notification: InstanceType<typeof CommunityNotification>) => CommunityNotificationSchema.parse({
  id: String(notification._id), userId: String(notification.userId), communityId: String(notification.communityId),
  type: notification.type, eventKey: notification.eventKey,
  ...(notification.readAt ? { readAt: notification.readAt.toISOString() } : {}), createdAt: notification.createdAt.toISOString(),
});
export const listNotifications = async (userId: string, limit = 50) => (await CommunityNotification.find({ userId: objectId(userId, "user"), type: { $in: LEGACY_COMMUNITY_NOTIFICATION_TYPES } }).sort({ createdAt: -1 }).limit(Math.max(1, Math.min(100, limit)))).map(notificationDto);

export const markNotificationRead = async (userId: string, notificationId: string) => {
  const notification = await CommunityNotification.findOneAndUpdate(
    { _id: objectId(notificationId, "notification"), userId: objectId(userId, "user"), type: { $in: LEGACY_COMMUNITY_NOTIFICATION_TYPES } },
    { $set: { readAt: new Date() } }, { new: true },
  );
  if (!notification) throw new AppError("Notification not found", 404, "NOT_FOUND");
  return notificationDto(notification);
};

export const notifyCommunityEventPublished = async (communityId: string, eventId: string) =>
  fanOutNotifications(objectId(communityId, "community"), {
    type: "event_published", eventKey: `event-published:${eventId}`,
  });
