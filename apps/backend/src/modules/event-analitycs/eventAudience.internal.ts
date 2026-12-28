import { Types } from "mongoose";
import { audienceRetentionFloor } from "../../shared/audience-analytics/audience-eligibility";
import { audienceCountStages, type InternalAudienceCounts } from "../../shared/audience-analytics/audience-count-stages";
import { User } from "../users/user.model";
import { audienceConsentAvailable } from "../users/user.service";
import { EventAnalytics } from "./eventAnalytics.model";

export async function countIsolatedEventAudience(
  eventId: Types.ObjectId,
  action: "view" | "attend",
  now: Date,
): Promise<InternalAudienceCounts | undefined> {
  if (!audienceConsentAvailable()) return undefined;
  const [counts] = await EventAnalytics.aggregate<InternalAudienceCounts>([
    { $match: { eventId, action, createdAt: { $gte: audienceRetentionFloor(now), $lte: now } } },
    ...audienceCountStages(User.collection.name),
  ]).option({ maxTimeMS: 3000 });
  return counts;
}
