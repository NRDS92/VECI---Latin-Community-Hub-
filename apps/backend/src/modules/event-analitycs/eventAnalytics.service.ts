import mongoose from "mongoose";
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
    return { already: false };
  });
};
export const trackEventAction = async ({
  eventId,
  userId,
  action,
}: {
  eventId: string;
  userId: string;
  action: "view";
}) => {
  try {
    const exists = await EventAnalytics.findOne({
      eventId,
      userId,
      action,
    });

    if (exists) return { already: true };

    await EventAnalytics.create({
      eventId,
      userId,
      action,
    });

    await Event.findByIdAndUpdate(eventId, {
      $inc: { "stats.views": 1 },
    });

    return { already: false };
  } catch (error: any) {
    if (error.code === 11000) {
    return { already: true };
    }
    throw error;
  }
};