import { z } from "zod";

const count = z.number().int().nonnegative();
const day = z.iso.date();

export const EventOrganizerAnalyticsResponseSchema = z.strictObject({
  success: z.literal(true),
  data: z.strictObject({
    event: z.strictObject({
      id: z.string(),
      title: z.string(),
      publicationStatus: z.enum(["PRIVATE", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"]).nullable(),
    }),
    totalViews: count,
    uniqueAuthenticatedViewers: count,
    currentConfirmedAttendees: count,
    authenticatedAttendanceConversionRate: z.number().min(0).max(1).nullable(),
    timeline: z.strictObject({
      from: z.iso.datetime(),
      timezone: z.literal("UTC"),
      retainedHistory: z.array(z.strictObject({ date: day, authenticatedViews: count, retainedConfirmations: count })).max(30),
      recordedDays: z.array(z.strictObject({
        day, anonymousViews: count, authenticatedViews: count, confirmations: count, cancellations: count,
      })).max(30),
    }),
  }),
});

export type EventOrganizerAnalytics = z.infer<typeof EventOrganizerAnalyticsResponseSchema>["data"];

const publishedBucket = z.strictObject({
  label: z.string().min(1),
  count: z.number().int().min(5),
  fraction: z.number().gt(0).max(1),
});
const coverage = z.enum(["partial", "undisclosed", "complete"]);
const distribution = (key: z.ZodString) => z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("unavailable") }),
  z.strictObject({ status: z.literal("suppressed") }),
  z.strictObject({ status: z.literal("empty") }),
  z.strictObject({
    status: z.literal("available"),
    coverage,
    groups: z.array(publishedBucket.extend({ key })).min(1),
  }),
]);

export const EventOrganizerAudienceSchema = z.strictObject({
  nationality: distribution(z.string().regex(/^[A-Z]{2}$/)),
  residenceCity: distribution(z.string().min(1)),
});

export const EventOrganizerAnalyticsAudienceResponseSchema = EventOrganizerAnalyticsResponseSchema.extend({
  data: EventOrganizerAnalyticsResponseSchema.shape.data.extend({
    audience: z.strictObject({
      viewers: EventOrganizerAudienceSchema,
      attendees: EventOrganizerAudienceSchema,
    }),
  }),
});

export type EventOrganizerAudience = z.infer<typeof EventOrganizerAnalyticsAudienceResponseSchema>["data"]["audience"];

const countDistribution = (key: z.ZodString) => z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("suppressed") }),
  z.strictObject({ status: z.literal("available"), groups: z.array(z.strictObject({
    key, label: z.string().min(1), count: count.min(5),
  })).min(1).max(10) }),
]);

const countCohort = z.strictObject({
  nationality: countDistribution(z.string().regex(/^[A-Z]{2}$/)),
  residenceCity: countDistribution(z.string().min(1)),
});

export const EventOrganizerAnalyticsAudienceCountsResponseSchema = EventOrganizerAnalyticsResponseSchema.extend({
  data: EventOrganizerAnalyticsResponseSchema.shape.data.extend({
    audienceCounts: z.strictObject({ viewers: countCohort, attendees: countCohort }),
  }),
});

export type EventOrganizerAudienceCounts = z.infer<typeof EventOrganizerAnalyticsAudienceCountsResponseSchema>["data"]["audienceCounts"];
