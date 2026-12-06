import type { PublicEvent } from "@ndrs92/contracts";

export function groupCommunityEvents<T extends Pick<PublicEvent, "dateStart" | "dateEnd">>(events: T[], now: number) {
    const cutoff = now - 30 * 24 * 60 * 60 * 1000;
    const rows = events.map(event => ({ event, start: Date.parse(event.dateStart), end: Date.parse(event.dateEnd ?? event.dateStart) }));
    return {
        current: rows.filter(row => row.end > now).sort((a, b) => a.start - b.start).map(row => row.event),
        completed: rows.filter(row => row.end >= cutoff && row.end <= now)
            .sort((a, b) => b.end - a.end).map(row => row.event),
    };
}
