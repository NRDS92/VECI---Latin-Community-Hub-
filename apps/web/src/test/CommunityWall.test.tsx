import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import type { CommunityPost, MembershipRequest } from "@ndrs92/contracts";
import CommunityWall from "@/components/community/CommunityWall";
import messages from "@/messages/en.json";

const api = vi.hoisted(() => ({
    list: vi.fn(), create: vi.fn(), edit: vi.fn(), remove: vi.fn(), like: vi.fn(),
    vote: vi.fn(), pin: vi.fn(), createPoll: vi.fn(), closePoll: vi.fn(),
    comments: vi.fn(), comment: vi.fn(), report: vi.fn(), reports: vi.fn(), resolve: vi.fn(), moderate: vi.fn(),
}));
vi.mock("@/features/communities/community-wall.api", () => ({ wallApi: api, reportReasons: ["spam"] }));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));

const post: CommunityPost = {
    id: "p1", communityId: "club", authorId: "viewer", author: { id: "viewer", name: "Member name" },
    type: "post", text: "First publication", images: [], createdAt: "2026-01-01T10:00:00Z", updatedAt: "2026-01-01T10:00:00Z",
};

function show(status: MembershipRequest["status"], role: MembershipRequest["role"] = "member") {
    return render(<NextIntlClientProvider locale="en" messages={messages} timeZone="UTC"><CommunityWall
        communityId="club" userId="viewer" membership={{ communityId: "club", status, role }} checking={false}
    /></NextIntlClientProvider>);
}

afterEach(() => {
    cleanup();
    vi.resetAllMocks();
    vi.restoreAllMocks();
});

it.each(["pending", "banned", "none"] as const)("keeps the feed and actions unavailable for %s membership", status => {
    show(status);
    expect(screen.getByText("Active membership is required to view this Wall.")).toBeVisible();
    expect(api.list).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Publish" })).not.toBeInTheDocument();
});

it("loads more posts and updates publications, likes and comments without a reload", async () => {
    api.list.mockResolvedValueOnce({ items: [post], nextCursor: post.id, reactions: { p1: { count: 0, liked: false } } })
        .mockResolvedValueOnce({ items: [{ ...post, id: "p2", authorId: "other", text: "Earlier publication" }] });
    api.like.mockResolvedValue({ count: 1, liked: true });
    api.comments.mockResolvedValue({ items: [] });
    api.comment.mockResolvedValue({ ...post, postId: post.id, id: "c1", text: "New comment" });
    api.edit.mockResolvedValue({ ...post, text: "Edited publication" });
    show("active");
    expect(await screen.findByText("First publication")).toBeVisible();
    expect(screen.queryByText("Pending reports")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "0 likes" }));
    expect(await screen.findByRole("button", { name: "1 like", pressed: true })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Load more posts" }));
    expect(await screen.findByText("Earlier publication")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Edit post"), { target: { value: "Edited publication" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Edited publication")).toBeVisible();
    fireEvent.click(screen.getAllByRole("button", { name: "Comments" })[0]);
    fireEvent.change(await screen.findByLabelText("Write a comment"), { target: { value: "New comment" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("New comment")).toBeVisible();
    expect(api.like).toHaveBeenCalledWith("club", "p1", true);
    expect(api.comment).toHaveBeenCalledWith("club", "p1", "New comment");
});

it("renders pinned polls ahead of older page items and updates the member ballot", async () => {
    const poll = { ...post, id: "poll", text: "When should we meet?" };
    const ballot = { options: ["Monday", "Friday"], closed: false };
    api.list.mockResolvedValueOnce({ items: [post], pinned: [poll], polls: { poll: ballot }, nextCursor: post.id })
        .mockResolvedValueOnce({ items: [post], pinned: [poll], polls: { poll: ballot } });
    api.vote.mockResolvedValue({ ...ballot, myVote: 1, results: [0, 1] });
    show("active");
    expect(await screen.findByText("Pinned")).toBeVisible();
    expect(screen.getAllByRole("article")[0]).toHaveTextContent(poll.text);
    expect(screen.queryByRole("button", { name: "Create poll" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Load more posts" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Load more posts" })).not.toBeInTheDocument());
    expect(screen.getAllByRole("article")).toHaveLength(2);
    fireEvent.click(screen.getByRole("radio", { name: "Friday" }));
    fireEvent.click(screen.getByRole("button", { name: "Vote" }));
    expect(await screen.findByText("1 vote")).toBeVisible();
    expect(api.vote).toHaveBeenCalledWith("club", "poll", 1);
});

it("lets managers publish announcements and moderate reported text using the existing actions", async () => {
    api.list.mockResolvedValue({ items: [], reactions: {} });
    api.create.mockResolvedValue({ ...post, type: "announcement", text: "Manager update" });
    const report = { id: "r1", targetId: "p1", targetType: "post", reason: "spam" };
    api.reports.mockResolvedValueOnce({ items: [report], previews: { r1: "Flagged text" } })
        .mockResolvedValueOnce({ items: [report], previews: {} });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    show("active", "admin");
    fireEvent.change(await screen.findByLabelText("Write a post"), { target: { value: "Manager update" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Announcement" }));
    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByText("Manager update")).toBeVisible();
    expect(api.create).toHaveBeenCalledWith("club", "Manager update", "announcement");
    fireEvent.click(screen.getByRole("button", { name: "Pending reports" }));
    expect(await screen.findByText("Flagged text")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Hide" }));
    await waitFor(() => expect(api.moderate).toHaveBeenCalledWith("club", { targetType: "post", targetId: "p1" }, "hidden"));
    await waitFor(() => expect(screen.queryByText("Manager update")).not.toBeInTheDocument());
});
