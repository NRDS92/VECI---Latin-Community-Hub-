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
