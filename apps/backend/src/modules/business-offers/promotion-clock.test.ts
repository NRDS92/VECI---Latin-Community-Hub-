import { type PromotionSchedule } from "@ndrs92/contracts";
import { businessPromotionZone, promotionAvailability, outsideOpeningHours } from "./promotion-clock";

const Sunday: PromotionSchedule = { weekdays: ["sunday"], startLocal: "22:00", endLocal: "02:00", timeZone: "Europe/Berlin" };
const at = (schedule: PromotionSchedule, now: string) => promotionAvailability(schedule, new Date(now));

it("starts inclusively, ends exclusively, and owns Monday by the Sunday start date", () => {
  const schedule = { ...Sunday, validThrough: "2026-01-04" };
  expect(at(schedule, "2026-01-04T20:59:59Z")?.state).toBe("upcoming");
  expect(at(schedule, "2026-01-04T21:00:00Z")?.state).toBe("active");
  expect(at(schedule, "2026-01-05T00:59:59Z")?.state).toBe("active");
  expect(at(schedule, "2026-01-05T01:00:00Z")).toBeUndefined();
});

it("finds a future occurrence without scanning years", () => {
  const result = at({ ...Sunday, validFrom: "2030-01-06" }, "2026-01-04T20:30:00Z");
  expect(result).toMatchObject({ state: "upcoming", startsAt: "2030-01-06T21:00:00.000Z",
    nextTransitionAt: "2030-01-06T21:00:00.000Z" });
});

it("shifts nonexistent spring starts and ends forward by the gap", () => {
  const now = "2026-03-29T00:15:00Z";
  expect(at({ ...Sunday, startLocal: "02:30", endLocal: "04:00" }, now)).toMatchObject({
    startsAt: "2026-03-29T01:30:00.000Z", endsAt: "2026-03-29T02:00:00.000Z",
  });
  expect(at({ ...Sunday, startLocal: "01:00", endLocal: "02:30" }, now)?.endsAt).toBe("2026-03-29T01:30:00.000Z");
});

it("uses the earlier repeated start and the later repeated end in autumn", () => {
  expect(at({ ...Sunday, startLocal: "02:15", endLocal: "02:45" }, "2026-10-25T01:00:00Z")).toMatchObject({
    state: "active", startsAt: "2026-10-25T00:15:00.000Z", endsAt: "2026-10-25T01:45:00.000Z",
  });
});

it("warns only when the weekly hours are reliable and unions overnight coverage", () => {
  const closed = { isOpen: false, intervals: [] };
  const hours = { monday: closed, tuesday: closed, wednesday: closed, thursday: closed,
    friday: closed, saturday: closed, sunday: { isOpen: true, intervals: [{ open: "21:30", close: "02:00" }] } };
  expect(outsideOpeningHours(Sunday)).toBe(false);
  expect(outsideOpeningHours(Sunday, hours)).toBe(false);
  expect(outsideOpeningHours({ ...Sunday, endLocal: "02:01" }, hours)).toBe(true);
  expect(outsideOpeningHours(Sunday, { ...hours, sunday: { isOpen: true, intervals: [] } })).toBe(false);
});

it("resolves Germany without a requesting-device or server timezone fallback", () => {
  expect(businessPromotionZone(" Deutschland ")).toBe("Europe/Berlin");
  expect(businessPromotionZone("United States")).toBeUndefined();
  expect(businessPromotionZone()).toBeUndefined();
});
