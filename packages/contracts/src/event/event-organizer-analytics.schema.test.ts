import { describe, expect, it } from "vitest";
import { EventOrganizerAnalyticsResponseSchema } from "./event-organizer-analytics.schema.js";

describe("organizer Event analytics response", () => {
  const data = {
    event: { id: "fixture", title: "Test Event", publicationStatus: null },
    totalViews: 23, uniqueAuthenticatedViewers: 0, currentConfirmedAttendees: 0,
    authenticatedAttendanceConversionRate: null,
    timeline: { from: "2026-01-01T00:00:00.000Z", timezone: "UTC", retainedHistory: [], recordedDays: [] },
  };
  it("supports historical totals with no known authenticated cohort", () => {
    expect(EventOrganizerAnalyticsResponseSchema.parse({ success: true, data }).data).toEqual(data);
  });
  it("rejects raw identity fields and invalid conversion ratios", () => {
    for (const extra of [{ visitors: [{ userId: "private", nationality: "DE" }] }, { authenticatedAttendanceConversionRate: 1.2 }]) {
      expect(EventOrganizerAnalyticsResponseSchema.safeParse({ success: true, data: { ...data, ...extra } }).success).toBe(false);
    }
  });
});
