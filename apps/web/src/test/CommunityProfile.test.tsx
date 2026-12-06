import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ManagedCommunityMember, PublicCommunity } from "@ndrs92/contracts";
import CommunityProfile from "@/components/community/CommunityProfile";
import { membershipActions } from "@/components/community/MembershipManagement";
import { groupCommunityEvents } from "@/features/communities/community-events";
import messages from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
    viewer: null as { _id: string } | null,
    getMembership: vi.fn(),
    join: vi.fn(),
    leave: vi.fn(),
    cancelMembershipRequest: vi.fn(),
    getMemberCount: vi.fn(),
}));
vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => ({ user: mocks.viewer, loading: false }) }));
vi.mock("@/features/communities/community.service", () => ({ communityService: mocks }));
vi.mock("@/i18n/navigation", () => ({
    Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const community: PublicCommunity = {
    id: "club", slug: "club", name: "Local Club", cityId: "Berlin", country: "Germany",
    images: { gallery: [] }, interests: [], contact: {}, memberCount: 1, createdAt: "2020-01-01T10:00:00.000Z",
};
function show() {
    render(<NextIntlClientProvider locale="en" messages={messages} timeZone="UTC"><CommunityProfile
        community={community} events={[]} now={Date.parse("2026-04-01T00:00:00Z")} eventsError={false} about={<p>Public description</p>} /></NextIntlClientProvider>);
}

afterEach(() => {
    cleanup();
    mocks.viewer = null;
    vi.resetAllMocks();
});

describe("Community profile membership", () => {
    it("keeps the profile public and offers sign-in instead of calling membership anonymously", () => {
        show();
        expect(screen.getByText("Public description")).toBeVisible();
        expect(screen.getByRole("link", { name: "Sign in to join" })).toHaveAttribute("href", "/login");
        fireEvent.click(screen.getByRole("tab", { name: "Wall" }));
        expect(screen.getByText("The Wall is available to active members.")).toBeVisible();
        expect(mocks.getMembership).not.toHaveBeenCalled();
    });

    it("joins an open Community, refreshes the count, then leaves through the existing API", async () => {
        mocks.viewer = { _id: "member" };
        const none = { communityId: "club", status: "none" };
        const active = { communityId: "club", status: "active", role: "member" };
        mocks.getMembership
            .mockResolvedValueOnce({ membership: none, policy: "open", memberCount: 1 })
            .mockResolvedValueOnce({ membership: active, policy: "open", memberCount: 2 })
            .mockResolvedValueOnce({ membership: none, policy: "open", memberCount: 1 });
        mocks.join.mockResolvedValue(active);
        mocks.leave.mockResolvedValue(undefined);
        show();
        fireEvent.click(await screen.findByRole("button", { name: "Join Community" }));
        expect(await screen.findByText("2 members")).toBeVisible();
        fireEvent.click(screen.getByRole("button", { name: "Leave Community" }));
        await waitFor(() => expect(mocks.leave).toHaveBeenCalledWith("club"));
        expect(await screen.findByText("1 member")).toBeVisible();
    });

    it("requests approval then cancels while pending", async () => {
        mocks.viewer = { _id: "applicant" };
        const none = { communityId: "club", status: "none" };
        const pending = { communityId: "club", status: "pending" };
        mocks.getMembership
            .mockResolvedValueOnce({ membership: none, policy: "approval", memberCount: 1 })
            .mockResolvedValueOnce({ membership: pending, policy: "approval", memberCount: 1 })
            .mockResolvedValueOnce({ membership: none, policy: "approval", memberCount: 1 });
        mocks.join.mockResolvedValue(pending);
        mocks.cancelMembershipRequest.mockResolvedValue(undefined);
        show();
        fireEvent.click(await screen.findByRole("button", { name: "Request membership" }));
        expect(await screen.findByText("Request pending")).toBeVisible();
        fireEvent.click(screen.getByRole("button", { name: "Cancel request" }));
        await waitFor(() => expect(mocks.cancelMembershipRequest).toHaveBeenCalledWith("club"));
        expect(await screen.findByRole("button", { name: "Request membership" })).toBeVisible();
    });

    it("hides membership and manager actions for a banned user", async () => {
        mocks.viewer = { _id: "banned" };
        mocks.getMembership.mockResolvedValue({ membership: { communityId: "club", status: "banned" }, policy: "open" });
        show();
        expect(await screen.findByText("Membership blocked")).toBeVisible();
        expect(screen.queryByRole("button", { name: "Join Community" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Manage membership" })).not.toBeInTheDocument();
    });

    it("offers the preselected event route to an active admin", async () => {
        mocks.viewer = { _id: "admin" };
        mocks.getMembership.mockResolvedValue({ membership: { communityId: "club", status: "active", role: "admin" } });
        show();
        expect(await screen.findByRole("link", { name: "Create an event" })).toHaveAttribute("href", "/create/event?community=club");
    });
});

describe("Community management action visibility", () => {
    const member: ManagedCommunityMember = { userId: "member", name: "Member", role: "member", status: "active" };
    it("keeps admin roles Owner-only and hides actions against the acting manager or another admin", () => {
        expect(membershipActions(member, "admin", false)).toEqual(["remove", "ban"]);
        expect(membershipActions(member, "owner", true)).toContain("assign_admin");
        expect(membershipActions({ ...member, role: "admin" }, "owner", true)).toContain("revoke_admin");
        expect(membershipActions({ ...member, role: "admin" }, "admin", false)).toEqual([]);
        expect(membershipActions(member, "member", true)).toEqual([]);
        expect(membershipActions({ ...member, status: "pending" }, "admin", false)).toEqual(["approve", "reject"]);
        expect(membershipActions({ ...member, status: "banned" }, "admin", false)).toEqual(["unban"]);
    });
});

describe("Community event dates", () => {
    it("uses end dates, includes the exact 30-day cutoff and keeps both lists ordered", () => {
        const now = Date.parse("2026-04-01T00:00:00Z");
        const iso = (delta: number) => new Date(now + delta).toISOString();
        const day = 86400000;
        const upcoming = { dateStart: iso(day) };
        const ongoing = { dateStart: iso(-35 * day), dateEnd: iso(1) };
        const endedNow = { dateStart: iso(-31 * day), dateEnd: iso(0) };
        const boundary = { dateStart: iso(-30 * day) };
        const old = { dateStart: iso(-30 * day - 1) };
        const result = groupCommunityEvents([old, boundary, upcoming, endedNow, ongoing], now);
        expect(result).toEqual({ current: [ongoing, upcoming], completed: [endedNow, boundary] });
    });
});
