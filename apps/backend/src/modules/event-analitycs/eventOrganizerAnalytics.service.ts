import { Types } from "mongoose";
import { AppError } from "../../shared/errors/AppError";
import { Publication } from "../../shared/public-content/publication/publication.model";
import { PUBLIC_CONTENT_TYPES } from "../../shared/public-content/constants/public-content.types";
import { Event, type IEvent } from "../events/event.model";
import { canManageEvent } from "../events/events.service";
import { EventEngagementDay } from "./eventEngagementDay.model";
import { EventAnalytics } from "./eventAnalytics.model";

type CohortCounts = { viewers: number; attendees: number; convertedViewers: number };
type Day = { date: string; authenticatedViews: number; retainedConfirmations: number };

export async function getOrganizerEventAnalytics(eventId: string, userId: string) {
  if (!Types.ObjectId.isValid(eventId)) throw new AppError("Invalid Event ID", 400, "INVALID_ID");
  const id = new Types.ObjectId(eventId);
  const event = await Event.findById(id).lean();
  if (!event || !await canManageEvent(event as unknown as IEvent, userId)) {
    throw new AppError("Event not found", 404, "NOT_FOUND");
  }

  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 29);
  const [publication, [counts], timeline, recordedDays] = await Promise.all([
    Publication.findOne({ entityType: PUBLIC_CONTENT_TYPES.EVENT, entityId: id.toHexString() }).select("status").lean(),
    EventAnalytics.aggregate<CohortCounts>([
      { $match: { eventId: id } },
      { $group: {
        _id: "$userId",
        viewed: { $max: { $cond: [{ $eq: ["$action", "view"] }, 1, 0] } },
        attending: { $max: { $cond: [{ $eq: ["$action", "attend"] }, 1, 0] } },
      } },
      { $group: {
        _id: null,
        viewers: { $sum: "$viewed" },
        attendees: { $sum: "$attending" },
        convertedViewers: { $sum: { $multiply: ["$viewed", "$attending"] } },
      } },
      { $project: { _id: 0 } },
    ]),
    EventAnalytics.aggregate<Day>([
      { $match: { eventId: id, createdAt: { $gte: since } } },
      { $group: {
        _id: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone: "UTC" } },
        authenticatedViews: { $sum: { $cond: [{ $eq: ["$action", "view"] }, 1, 0] } },
        retainedConfirmations: { $sum: { $cond: [{ $eq: ["$action", "attend"] }, 1, 0] } },
      } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: "$_id", authenticatedViews: 1, retainedConfirmations: 1 } },
    ]),
    EventEngagementDay.find({ eventId: id, day: { $gte: since.toISOString().slice(0, 10) } })
      .select("day anonymousViews authenticatedViews confirmations cancellations -_id").sort({ day: 1 }).lean(),
  ]);
  const viewers = counts?.viewers ?? 0;
  return {
    event: { id: id.toHexString(), title: event.title, publicationStatus: publication?.status ?? null },
    totalViews: event.stats?.views ?? 0,
    uniqueAuthenticatedViewers: viewers,
    currentConfirmedAttendees: counts?.attendees ?? 0,
    authenticatedAttendanceConversionRate: viewers ? (counts?.convertedViewers ?? 0) / viewers : null,
    timeline: { from: since.toISOString(), timezone: "UTC" as const, retainedHistory: timeline, recordedDays },
  };
}
