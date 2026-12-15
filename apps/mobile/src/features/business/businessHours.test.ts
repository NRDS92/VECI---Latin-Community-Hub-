import { OpeningHoursSchema } from "@ndrs92/contracts";
import { businessClock, businessTimeZone, openingIntervals, openingState, orderedWeekdays, weekdays } from "./businessHours";

const hours = OpeningHoursSchema.parse(Object.fromEntries(weekdays.map(day => [day, {
  isOpen: day === "sunday" || day === "monday",
  intervals: day === "sunday" ? [{ open: "22:00", close: "02:00" }]
    : day === "monday" ? [{ open: "09:00", close: "12:00" }, { open: "15:00", close: "18:00" }] : [],
}])));

it("uses the business's known zone rather than the device zone", () => {
  expect(businessTimeZone("Deutschland")).toBe("Europe/Berlin");
  expect(businessTimeZone(undefined)).toBeUndefined();
  expect(businessClock(new Date("2026-12-13T23:30:00Z"), "Europe/Berlin")).toEqual({ day: 0, time: 30 });
});

it("resolves overnight wraparound and the next distinct opening", () => {
  expect(openingState(hours, 0, 60)).toEqual({ open: true, next: 120 });
  expect(openingState(hours, 0, 120)).toEqual({ open: false, next: 540 });
  expect(openingState(hours, 0, 750)).toEqual({ open: false, next: 900 });
});

it("does not claim Closed when a schedule cannot be interpreted", () => {
  const unknown = { isOpen: true, intervals: [{ open: "25:00", close: "10:00" }] };
  expect(openingIntervals(unknown)).toBeUndefined();
  expect(openingState({ ...hours, friday: unknown }, 0, 60)).toBeUndefined();
});

it("shows three days from today and expands to seven unique days across the week boundary", () => {
  expect(orderedWeekdays(6, 3).map(row => row.day)).toEqual(["sunday", "monday", "tuesday"]);
  expect(orderedWeekdays(6, 7).map(row => row.day)).toEqual(["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]);
});
