import mongoose from "mongoose";
import { incrementEventEngagementDay } from "./eventEngagementDay.model";
import { EventAnalytics } from "./eventAnalytics.model";
import { Event } from "../events/event.model";
import { Business } from "../business/business.model";
import { Community } from "../community/community.models";
import { withAccountTransaction } from "../users/active-account-lock";
import { AppError } from "../../shared/errors/AppError";
import { MODERATION_STATUS } from "../../shared/constants/moderation";

export const registerForEvent = async (eventId: string, userId: string) => {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new AppError("Invalid Event ID", 400, "INVALID_ID");
  }

  const availability = { status: "active", "moderation.status": MODERATION_STATUS.APPROVED };
  const registration = { eventId, userId, action: "attend" as const };
  return withAccountTransaction(userId, async (session) => {
    const event = await Event.findById(eventId).session(session);
    if (!event) throw new AppError("Event not found", 404, "NOT_FOUND");
    if (event.status !== "active" || event.moderation.status !== MODERATION_STATUS.APPROVED) {
      throw new AppError("Event is unavailable", 409, "EVENT_UNAVAILABLE");
    }

    // Hydrated legacy Events can expose an empty Mongoose nested organizer.
    const { type, id } = event.organizer ?? {};
    if ((type || id) && (!id || (type !== "business" && type !== "community"))) {
      throw new AppError("Event organizer is unavailable", 409, "ORGANIZER_UNAVAILABLE");
    }
    const organizerId = id ?? event.businessId;
    const organizerType = id ? type : "business";
    if (organizerId) {
      // Eligibility depends on the organizer's lifecycle, independent of the
      // attendee's membership or permissions in the organizer.
      const filter = { _id: organizerId, ...availability };
      // A real write conflicts with lifecycle transitions on this organizer.
      const update = { $inc: { __v: 1 } };
      const options = { session, timestamps: false };
      const guard = organizerType === "community"
        ? await Community.updateOne({ ...filter, owner: { $ne: null }, lifecycleState: { $nin: ["ownerless", "closed"] } }, update, options)
        : await Business.updateOne(filter, update, options);
      if (!guard.matchedCount) throw new AppError("Event organizer is unavailable", 409, "ORGANIZER_UNAVAILABLE");
    }

    if (await EventAnalytics.exists(registration).session(session)) return { already: true };

    await EventAnalytics.create([registration], { session });
    await Event.updateOne({ _id: event._id }, { $inc: { "stats.attendees": 1 } }, { session });
    await incrementEventEngagementDay(eventId, "confirmations", session);
    return { already: false };
  });
};
export const cancelEventAttendance = async (eventId: string, userId: string) => {
  if (!mongoose.Types.ObjectId.isValid(eventId)) throw new AppError("Invalid Event ID", 400, "INVALID_ID");
  return withAccountTransaction(userId, async (session) => {
    const event = await Event.findById(eventId).session(session);
    if (!event) throw new AppError("Event not found", 404, "NOT_FOUND");
    const result = await EventAnalytics.deleteOne({ eventId, userId, action: "attend" }, { session });
    if (result.deletedCount) {
      await Event.updateOne({ _id: event._id }, [{ $set: { "stats.attendees": { $max: [0, { $subtract: [{ $ifNull: ["$stats.attendees", 0] }, 1] }] } } }], { session, updatePipeline: true });
      await incrementEventEngagementDay(eventId, "cancellations", session);
    }
  });
};

export const trackEventAction = async ({ eventId, userId, action }: {
  eventId: string;
  userId?: string;
  action: "view";
}) => {
  if (!mongoose.Types.ObjectId.isValid(eventId)) throw new AppError("Invalid Event ID", 400, "INVALID_ID");
  const availability = { _id: eventId, status: "active", "moderation.status": MODERATION_STATUS.APPROVED };
  if (!userId) {
    const session = await mongoose.startSession();
    try {
      return await session.withTransaction(async () => {
        const event = await Event.findOneAndUpdate(availability, { $inc: { "stats.views": 1 } }, {
          returnDocument: "after", timestamps: false, session,
        });
        if (!event) throw new AppError("Event not found", 404, "NOT_FOUND");
        await incrementEventEngagementDay(eventId, "anonymousViews", session);
        return { already: false, views: event.stats?.views ?? 0 };
      }, { timeoutMS: 15_000 });
    } finally {
      await session.endSession();
    }
  }
  return withAccountTransaction(userId, async (session) => {
    const event = await Event.findOne(availability).session(session);
    if (!event) throw new AppError("Event not found", 404, "NOT_FOUND");
    const view = { eventId, userId, action };
    if (await EventAnalytics.exists(view).session(session)) return { already: true, views: event.stats?.views ?? 0 };
    await EventAnalytics.create([view], { session });
    await Event.updateOne(availability, { $inc: { "stats.views": 1 } }, { session, timestamps: false });
    await incrementEventEngagementDay(eventId, "authenticatedViews", session);
    return { already: false, views: (event.stats?.views ?? 0) + 1 };
  });
};
