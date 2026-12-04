import { createHash } from "node:crypto";
import { Types, type ClientSession } from "mongoose";
import { CommunitySuspensionNoticesResponseSchema } from "@ndrs92/contracts";
import { PUBLIC_CONTENT_TYPES } from "../../shared/public-content/constants/public-content.types";
import { Publication } from "../../shared/public-content/publication/publication.model";
import { PUBLICATION_STATUS } from "../../shared/public-content/publication/publication-status";
import { unpublish } from "../../shared/public-content/publication/publication.service";
import { Event } from "../events/event.model";
import { EventAnalytics } from "../event-analitycs/eventAnalytics.model";
import { tryLockActiveAccount } from "../users/active-account-lock";
import { Community, CommunityNotification } from "./community.models";
import { CommunityLifecycleRequest } from "./community-lifecycle.model";

export async function unpublishCommunity(communityId: Types.ObjectId, session: ClientSession) {
  const publication = await Publication.findOne({
    entityType: PUBLIC_CONTENT_TYPES.COMMUNITY, entityId: String(communityId), status: PUBLICATION_STATUS.PUBLISHED,
  }).session(session);
  if (!publication) return false;
  await unpublish(String(publication._id), session);
  return true;
}

async function notifyAttendees(communityId: Types.ObjectId, transitionId: Types.ObjectId, session: ClientSession) {
  const events = await Event.find({ "organizer.type": "community", "organizer.id": communityId })
    .select("_id").session(session).lean();
  for (const event of events) {
    const eventId = event._id;
    const context = JSON.stringify([String(communityId), String(eventId), String(transitionId)]);
    const eventKey = "community_suspended:v1:" + createHash("sha256").update(context, "utf8").digest("hex");
    const now = new Date();
    const attendees = EventAnalytics.find({ eventId, action: "attend" }).select("userId")
      .sort({ userId: 1 }).session(session).lean().cursor();
    for await (const { userId } of attendees) {
      // The inbox and lifecycle transition become visible on the same commit.
      // Writing the recipient document serializes insertion with recipient deletion.
      if (!await tryLockActiveAccount(userId, session)) continue;
      await CommunityNotification.updateOne({ userId, eventKey }, {
        $setOnInsert: { userId, eventKey, communityId, eventId, type: "community_suspended", createdAt: now, updatedAt: now },
      }, { session, upsert: true, timestamps: false, setDefaultsOnInsert: false }).exec();
    }
  }
}

export async function suspendOwnedCommunities(ownerId: Types.ObjectId, session: ClientSession) {
  const communities = await Community.find({ owner: ownerId }).sort({ _id: 1 }).session(session);
  for (const community of communities) {
    if (community.lifecycleState === "closed") {
      community.owner = null;
      await community.save({ session });
      continue;
    }
    const transitionId = new Types.ObjectId();
    community.owner = null;
    community.lifecycleState = "ownerless";
    community.suspensionId = transitionId;
    community.statusBeforeOwnerless = community.status;
    community.status = "suspended";
    community.ownershipRevision = (community.ownershipRevision ?? 0) + 1;
    // Write the organizer before reading participants so registrations must
    // either commit in this snapshot or retry and observe suspension.
    await community.save({ session });
    community.publishedBeforeOwnerless = await unpublishCommunity(community._id as Types.ObjectId, session);
    await community.save({ session });
    await notifyAttendees(community._id as Types.ObjectId, transitionId, session);
  }
}

export async function redactLifecycleAccount(userId: Types.ObjectId, session: ClientSession) {
  for (const field of ["ownerId", "successorId", "applicantId"]) {
    await CommunityLifecycleRequest.updateMany(
      { [field]: userId }, { $unset: { [field]: 1 }, $set: { redacted: true } }, { session },
    );
  }
  for (const field of ["successorDecision.actorId", "reviewDecision.actorId"]) {
    await CommunityLifecycleRequest.updateMany({ [field]: userId }, { $unset: { [field]: 1 } }, { session });
  }
}

export async function listSuspensionNotices(userId: string) {
  const notices = await CommunityNotification.find({ userId, type: "community_suspended" })
    .sort({ createdAt: -1, _id: -1 }).lean();
  return CommunitySuspensionNoticesResponseSchema.parse({
    success: true, data: notices.map((notice) => ({
      id: String(notice._id), userId: String(notice.userId), communityId: String(notice.communityId),
      eventId: notice.eventId?.toString(), type: notice.type, eventKey: notice.eventKey,
      createdAt: notice.createdAt.toISOString(), readAt: notice.readAt?.toISOString(),
    })),
  });
}
