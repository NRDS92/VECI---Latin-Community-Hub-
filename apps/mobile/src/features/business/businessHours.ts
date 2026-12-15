import type { PublicBusiness } from "@ndrs92/contracts";

export const weekdays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
type Hours = NonNullable<PublicBusiness["profile"]["openingHours"]>;
const dayMinutes = 1440;
const weekMinutes = 7 * dayMinutes;

export function businessTimeZone(country?: string) {
  return ["de", "deu", "germany", "deutschland", "alemania"].includes(country?.trim().toLowerCase() ?? "")
    ? "Europe/Berlin" : undefined;
}

function minute(value: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return undefined;
  const [hour, mins] = value.split(":").map(Number);
  return hour * 60 + mins;
}

export function openingIntervals(day: Hours[keyof Hours]) {
  if (!day.isOpen) return [];
  const intervals = day.intervals.map(({ open, close }) => {
    const start = minute(open), end = minute(close);
    return start === undefined || end === undefined || start === end ? undefined : {
      start, end: end < start ? end + dayMinutes : end,
    };
  });
  return !intervals.length || intervals.some(value => value === undefined) ? undefined
    : intervals.filter(value => value !== undefined);
}

export function businessClock(now: Date, zone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "long", hourCycle: "h23",
    hour: "2-digit", minute: "2-digit" }).formatToParts(now);
  const day = weekdays.findIndex(key => key === parts.find(part => part.type === "weekday")?.value.toLowerCase());
  return { day, time: Number(parts.find(part => part.type === "hour")?.value) * 60
    + Number(parts.find(part => part.type === "minute")?.value) };
}

export function openingState(hours: Hours, day: number, time: number) {
  const rows = weekdays.map(key => openingIntervals(hours[key]));
  if (day < 0 || !Number.isFinite(time) || rows.some(row => row === undefined)) return undefined;
  const now = day * dayMinutes + time;
  const week = rows.flatMap((intervals, index) => (intervals ?? []).map(({ start, end }) => ({
    start: index * dayMinutes + start, end: index * dayMinutes + end,
  })));
  const intervals = [-weekMinutes, 0, weekMinutes].flatMap(offset =>
    week.map(({ start, end }) => ({ start: start + offset, end: end + offset }))).sort((a, b) => a.start - b.start);
  const merged: typeof intervals = [];
  for (const interval of intervals) {
    const last = merged.at(-1);
    if (last && interval.start <= last.end) last.end = Math.max(last.end, interval.end);
    else merged.push(interval);
  }
  const current = merged.find(({ start, end }) => start <= now && end > now);
  const next = current?.end ?? merged.find(({ start }) => start > now)?.start;
  return { open: Boolean(current), next: next !== undefined && next <= now + weekMinutes ? next : undefined };
}

export function formatBusinessTime(minutes: number, locale: string) {
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" })
    .format(new Date((minutes % dayMinutes) * 60_000));
}

export function orderedWeekdays(today: number, count: 3 | 7) {
  const start = today >= 0 && today < weekdays.length ? today : 0;
  return Array.from({ length: count }, (_, offset) => {
    const index = (start + offset) % weekdays.length;
    return { day: weekdays[index], index };
  });
}
