import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import CommunityInbox from "@/components/community/CommunityInbox";
import messages from "@/messages/en.json";

const mocks = vi.hoisted(() => ({ list: vi.fn(), read: vi.fn(), readAll: vi.fn(), push: vi.fn() }));
vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => ({ user: { _id: "member" }, loading: false }) }));
vi.mock("@/features/communities/community-notifications.api", () => ({ inboxApi: mocks }));
vi.mock("@/i18n/navigation", () => ({ Link: "a", useRouter: () => ({ push: mocks.push }) }));
const item = {
    id: "000000000000000000000001", type: "post_likes", communitySlug: "community",
    postId: "000000000000000000000002", count: 2, createdAt: "2026-01-01T10:00:00Z",
};

function show() {
    render(<NextIntlClientProvider locale="en" messages={messages} timeZone="UTC"><CommunityInbox /></NextIntlClientProvider>);
}

afterEach(() => {
    cleanup();
    vi.resetAllMocks();
});

it("loads grouped likes, switches to unread, and marks all as read", async () => {
    mocks.list.mockResolvedValueOnce({ items: [item], unreadCount: 1 })
        .mockResolvedValueOnce({ items: [item], unreadCount: 1 })
        .mockResolvedValueOnce({ items: [], unreadCount: 0 });
    mocks.readAll.mockResolvedValue(undefined);
    show();
    expect(await screen.findByText("2 likes on your publication")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Unread" }));
    await waitFor(() => expect(mocks.list).toHaveBeenLastCalledWith("unread", undefined, expect.any(AbortSignal)));
    fireEvent.click(await screen.findByRole("button", { name: "Mark all as read" }));
    expect(await screen.findByText("No notifications to display.")).toBeVisible();
});

it("revalidates before navigating to the publication and handles withdrawn access", async () => {
    mocks.list.mockResolvedValueOnce({ items: [item], unreadCount: 1 })
        .mockResolvedValueOnce({ items: [], unreadCount: 0 });
    mocks.read.mockRejectedValue({ isAxiosError: true, response: { status: 404 } });
    show();
    fireEvent.click(await screen.findByRole("button", { name: "2 likes on your publication" }));
    expect(await screen.findByText("This publication is no longer available.")).toBeVisible();
    expect(mocks.push).not.toHaveBeenCalled();
});
