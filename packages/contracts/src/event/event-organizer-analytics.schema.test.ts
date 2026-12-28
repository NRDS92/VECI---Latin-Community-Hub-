import { describe, expect, it } from "vitest";
import { EventOrganizerAnalyticsAudienceCountsResponseSchema, EventOrganizerAnalyticsAudienceResponseSchema, EventOrganizerAnalyticsResponseSchema } from "./event-organizer-analytics.schema.js";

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
  it("keeps the legacy shape strict alongside the audience representation", () => {
    const unavailable = { status: "unavailable" };
    const audience = {
      viewers: { nationality: unavailable, residenceCity: unavailable },
      attendees: { nationality: unavailable, residenceCity: unavailable },
    };
    expect(EventOrganizerAnalyticsResponseSchema.safeParse({ success: true, data: { ...data, audience } }).success).toBe(false);
    expect(EventOrganizerAnalyticsAudienceResponseSchema.safeParse({ success: true, data: { ...data, audience } }).success).toBe(true);
    const accepts = (nationality: unknown) => EventOrganizerAnalyticsAudienceResponseSchema.safeParse({
      success: true,
      data: { ...data, audience: { ...audience, viewers: { ...audience.viewers, nationality } } },
    }).success;
    const available = { status: "available", coverage: "partial", groups: [{ key: "DE", label: "Germany", count: 5, fraction: 0.5 }] };
    expect(accepts(available)).toBe(true);
    expect(accepts({ ...available, groups: [{ ...available.groups[0], count: 4 }] })).toBe(false);
    expect(accepts({ ...available, groups: [{ ...available.groups[0], userId: "private" }] })).toBe(false);
    expect(accepts({ status: "suppressed", groups: available.groups })).toBe(false);
    expect(accepts({ status: "empty" })).toBe(true);
  });
  it("allows only counts in published categories and no values for entirely suppressed distributions", () => {
    const suppressed = { status: "suppressed" };
    const audience = { nationality: suppressed, residenceCity: suppressed };
    const payload = (nationality: unknown) => ({ success: true, data: { ...data,
      audienceCounts: { viewers: { ...audience, nationality }, attendees: audience },
    } });
    const parsed = (nationality: unknown) => EventOrganizerAnalyticsAudienceCountsResponseSchema.safeParse(payload(nationality)).success;
    const group = { key: "DE", label: "Germany", count: 5 };
    expect(parsed(suppressed)).toBe(true);
    expect(parsed({ status: "available", groups: [group] })).toBe(true);
    expect(parsed({ status: "suppressed", count: 0 })).toBe(false);
    expect(parsed({ status: "available", groups: [{ ...group, count: 0 }] })).toBe(false);
    expect(parsed({ status: "available", groups: [{ ...group, fraction: 0.25 }] })).toBe(false);
    expect(parsed({ status: "available", groups: [{ ...group, userId: "private" }] })).toBe(false);
    expect(EventOrganizerAnalyticsResponseSchema.safeParse(payload(suppressed)).success).toBe(false);
  });
});
