import { retireIsolatedAudienceReleases } from "../../shared/audience-analytics/audience-release-ledger";
import mongoose from "mongoose";
import { removeBusinessOfferAccountReferences } from "../business-offers/business-offer.model";
import { Business } from "../business/business.model";
import { removeUserBusinessEngagement } from "../business/business-engagement.service";
import {
  Community,
  CommunityComment,
  CommunityContentReport,
  CommunityMembership,
  CommunityNotification,
  CommunityPost,
  CommunityPostLike,
  CommunityPollVote,
} from "../community/community.models";
import { redactLifecycleAccount, suspendOwnedCommunities } from "../community/community-suspension.service";
import { EventAnalytics } from "../event-analitycs/eventAnalytics.model";
import { Event } from "../events/event.model";
import { Freelancer } from "../freelancer/freelancer.model";
import { AppError } from "../../shared/errors/AppError";
import { User } from "./user.model";

export const deleteAccountWithReferences = async (userId: string) => {
  await retireIsolatedAudienceReleases();
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      // The transactional delete conflicts with concurrent quota reservations
      // and attendance writes. Any failed precondition restores the account.
      const user = await User.findByIdAndDelete(userId).session(session);
      if (!user) throw new AppError("User not found", 404, "NOT_FOUND");
      if (
        await Business.exists({ owner: user._id }).session(session) ||
        await Freelancer.exists({ ownerId: user._id }).session(session) ||
        await Event.exists({ createdBy: user._id }).session(session)
      ) {
        throw new AppError("Owned resources must be resolved before deleting this account", 409, "ACCOUNT_HAS_OWNED_RESOURCES");
      }

      await suspendOwnedCommunities(user._id, session);
      await redactLifecycleAccount(user._id, session);

      const memberships = await CommunityMembership.find({ userId, status: "active" })
        .select("communityId").session(session).lean();
      await CommunityMembership.deleteMany({ userId }, { session });
      for (const { communityId } of memberships) {
        const memberCount = await CommunityMembership.countDocuments({ communityId, status: "active" }).session(session);
        await Community.updateOne({ _id: communityId }, { $set: { memberCount } }, { session });
      }
      await CommunityMembership.updateMany({ reviewedBy: user._id }, { $unset: { reviewedBy: 1 } }, { session });

      const posts = await CommunityPost.find({ authorId: user._id }).select("_id").session(session).lean();
      const postIds = posts.map(({ _id }) => _id);
      const commentFilter = { authorId: user._id };
      const comments = await CommunityComment.find(commentFilter).select("_id").session(session).lean();

      await CommunityContentReport.deleteMany({
        $or: [
          { reporterId: user._id },
          { targetType: "post", targetId: { $in: postIds } },
          { targetType: "comment", targetId: { $in: comments.map(({ _id }) => _id) } },
        ],
      }, { session });
      await CommunityContentReport.updateMany({ resolvedBy: user._id }, { $unset: { resolvedBy: 1 } }, { session });
      await CommunityComment.deleteMany(commentFilter, { session });
      await CommunityPostLike.deleteMany({ $or: [{ userId: user._id }, { postId: { $in: postIds } }] }, { session });
      await CommunityPollVote.deleteMany({ $or: [{ userId: user._id }, { postId: { $in: postIds } }] }, { session });
      // Keep replies from other members attached to a redacted, hidden post.
      await CommunityPost.updateMany(
        { authorId: user._id },
        { $set: { status: "removed", text: "[deleted]", images: [] }, $unset: { authorId: 1, pinnedAt: 1, pollOptions: 1, pollClosesAt: 1, pollClosedAt: 1, pollClosedBy: 1, notifyPollCreated: 1 } },
        { session },
      );
      await CommunityNotification.deleteMany({
        $or: [{ userId }, { postId: { $in: postIds } }, { commentId: { $in: comments.map(({ _id }) => _id) } }, { eventKey: { $in: postIds.map((id) => `announcement:${id}`) } }],
      }, { session });

      const participation = await EventAnalytics.find({ userId }).select("eventId action").session(session).lean();
      await EventAnalytics.deleteMany({ userId }, { session });
      for (const { eventId, action } of participation) {
        const field = action === "attend" ? "stats.attendees" : "stats.views";
        await Event.updateOne({ _id: eventId, [field]: { $gt: 0 } }, { $inc: { [field]: -1 } }, { session });
      }

      const reviewedBy = { "moderation.reviewedBy": user._id };
      const clearReviewer = { $unset: { "moderation.reviewedBy": 1 } };
      await Community.updateMany(reviewedBy, clearReviewer, { session });
      await Event.updateMany(reviewedBy, clearReviewer, { session });
      await Business.updateMany(reviewedBy, clearReviewer, { session });
      await Business.updateMany({ "verification.verifiedBy": user._id }, { $unset: { "verification.verifiedBy": 1 } }, { session });
      await Freelancer.updateMany(reviewedBy, clearReviewer, { session });
      await removeUserBusinessEngagement(userId, session);
      await removeBusinessOfferAccountReferences(user._id, session);
    }, { timeoutMS: 15_000 });
  } finally {
    await session.endSession();
  }
};
