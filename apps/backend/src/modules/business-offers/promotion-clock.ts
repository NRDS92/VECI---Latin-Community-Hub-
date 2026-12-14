import { promotionWeekdays, type PromotionAvailability, type PromotionSchedule } from "@ndrs92/contracts";
import type { OpeningHours } from "../business/business.model";

const hour = 3600000;
const day = 24 * hour;
const weekMinutes = 7 * 1440;
const germany = new Set(["de", "deu", "germany", "deutschland", "alemania"]);

export function businessPromotionZone(country?: string) {
  return country && germany.has(country.trim().toLowerCase()) ? "Europe/Berlin" : undefined;
}

function localClock(zone: string) {
  const format = new Intl.DateTimeFormat("en-GB", { timeZone: zone, year: "numeric", month: "2-digit",
    day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return (value: number) => {
    const parts = Object.fromEntries(format.formatToParts(value).map(part => [part.type, Number(part.value)]));
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  };
}

function instantAt(clock: (value: number) => number, wall: number, last: boolean) {
  const offsets = new Set([-36, 0, 36].map(offset => {
    const sample = wall + offset * hour;
    return clock(sample) - sample;
  }));
  const candidates = [...offsets].map(offset => wall - offset).sort((a, b) => a - b);
  const exact = candidates.filter(candidate => clock(candidate) === wall);
  if (exact.length) return last ? exact.at(-1)! : exact[0];
  // In a DST gap, choose the wall time shifted forward by the offset change.
  return candidates.filter(candidate => clock(candidate) > wall)
    .sort((a, b) => clock(a) - clock(b))[0];
}

function minutes(time: string) {
  const [hours, mins] = time.split(":").map(Number);
  return hours * 60 + mins;
}

export function promotionAvailability(schedule: PromotionSchedule, now: Date): PromotionAvailability | undefined {
  const clock = localClock(schedule.timeZone);
  const localToday = Math.floor(clock(now.getTime()) / day) * day;
  const from = schedule.validFrom ? Date.parse(schedule.validFrom) : -Infinity;
  const through = schedule.validThrough ? Date.parse(schedule.validThrough) : Infinity;
  const first = Math.max(from, localToday - day);
  const overnight = schedule.endLocal < schedule.startLocal;
  for (let date = first; date <= Math.min(through, first + 8 * day); date += day) {
    const weekday = promotionWeekdays[(new Date(date).getUTCDay() + 6) % 7];
    if (!schedule.weekdays.includes(weekday)) continue;
    const starts = instantAt(clock, date + minutes(schedule.startLocal) * 60000, false);
    const ends = instantAt(clock, date + (overnight ? day : 0) + minutes(schedule.endLocal) * 60000, true);
    if (starts >= ends || ends <= now.getTime()) continue;
    if (!Number.isFinite(starts) || !Number.isFinite(ends)) continue;
    const active = starts <= now.getTime();
    return {
      state: active ? "active" : "upcoming", startsAt: new Date(starts).toISOString(),
      endsAt: new Date(ends).toISOString(), nextTransitionAt: new Date(active ? ends : starts).toISOString(),
    };
  }
  return undefined;
}

const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;

export function outsideOpeningHours(schedule: PromotionSchedule, hours?: OpeningHours) {
  if (!hours) return false;
  const ranges: { start: number; end: number }[] = [];
  for (const [index, weekday] of promotionWeekdays.entries()) {
    const entry = hours[weekday];
    if (!entry || typeof entry.isOpen !== "boolean" || !Array.isArray(entry.intervals)) return false;
    if (!entry.isOpen) continue;
    if (!entry.intervals.length) return false;
    for (const interval of entry.intervals) {
      if (!validTime.test(interval.open) || !validTime.test(interval.close) || interval.open === interval.close) return false;
      const start = index * 1440 + minutes(interval.open);
      const end = index * 1440 + minutes(interval.close) + (interval.close < interval.open ? 1440 : 0);
      ranges.push({ start, end }, { start: start - weekMinutes, end: end - weekMinutes },
        { start: start + weekMinutes, end: end + weekMinutes });
    }
  }
  ranges.sort((a, b) => a.start - b.start);
  return schedule.weekdays.some(weekday => {
    const offset = promotionWeekdays.indexOf(weekday) * 1440;
    let covered = offset + minutes(schedule.startLocal);
    const end = offset + minutes(schedule.endLocal) + (schedule.endLocal < schedule.startLocal ? 1440 : 0);
    for (const range of ranges) {
      if (range.start > covered) break;
      covered = Math.max(covered, range.end);
      if (covered >= end) return false;
    }
    return true;
  });
}
