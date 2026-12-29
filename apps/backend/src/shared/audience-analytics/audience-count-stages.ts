import type { PipelineStage } from "mongoose";
import { audiencePolicyVersion } from "./audience-eligibility";

type Bucket = { _id: string | null; count: number };
export type InternalAudienceCounts = {
  eligible: { count: number }[];
  nationalities: Bucket[];
  residenceCities: Bucket[];
};

// Input must be scoped and time-bounded by the owning domain before these stages.
export function audienceCountStages(userCollection: string): PipelineStage[] {
  return [
    { $group: { _id: "$userId", lastInteraction: { $max: "$createdAt" } } },
    { $lookup: {
      from: userCollection,
      localField: "_id",
      foreignField: "_id",
      let: { interaction: "$lastInteraction" },
      pipeline: [
        { $match: {
          accountStatus: "active",
          "audienceAnalyticsConsent.status": "accepted",
          "audienceAnalyticsConsent.version": audiencePolicyVersion,
          "audienceAnalyticsConsent.withdrawnAt": null,
          "audienceAnalyticsConsent.grantedAt": { $type: "date" },
          $expr: { $lte: ["$audienceAnalyticsConsent.grantedAt", "$$interaction"] },
        } },
        { $project: {
          _id: 0,
          nationality: { $ifNull: ["$nationalityCountryCode", null] },
          residenceCity: { $ifNull: ["$cityId", null] },
        } },
      ],
      as: "profile",
    } },
    { $unwind: "$profile" },
    { $facet: {
      eligible: [{ $count: "count" }],
      nationalities: [
        { $group: { _id: "$profile.nationality", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 250 },
      ],
      residenceCities: [
        { $group: { _id: "$profile.residenceCity", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 25 },
      ],
    } },
  ];
}
