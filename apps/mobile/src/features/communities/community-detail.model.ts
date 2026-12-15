import type { MembershipRequest, PublicEvent } from "@ndrs92/contracts";

export function communityPermissions(membership?: MembershipRequest) {
  const member = membership?.status === "active";
  return { member, manager: member && (membership.role === "owner" || membership.role === "admin") };
}

export function splitCommunityEvents(events: PublicEvent[], now: number) {
  const current: PublicEvent[] = [];
  const previous: PublicEvent[] = [];
  for (const event of events) {
    const end = Date.parse(event.dateEnd ?? event.dateStart);
    (end > now ? current : previous).push(event);
  }
  return { current, previous };
}

export function nextCommunityCursor(page: { nextCursor?: string }, _pages: unknown[], _last: unknown, cursors: (string | undefined)[]) {
  return page.nextCursor && !cursors.includes(page.nextCursor) ? page.nextCursor : undefined;
}
