import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OwnerCommunity } from "@ndrs92/contracts";
import ManageCommunityPage from "@/app/[locale]/user/myCommunities/[id]/page";
import messages from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
  viewer: { id: "owner" },
  getOwner: vi.fn(),
  update: vi.fn(),
  getCurrentClosure: vi.fn(),
  requestClosure: vi.fn(),
  getMembershipRequests: vi.fn(),
  getMembers: vi.fn(),
  manageMember: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "community" }) }));
vi.mock("@/components/auth/AuthProvider", () => ({
  useAuth: () => ({ user: { _id: mocks.viewer.id }, loading: false }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("@/features/communities/community.service", () => ({ communityService: mocks }));
vi.mock("@/components/ui/citySelector/CitySelector", () => ({
  default: ({ value }: { value: string }) => <input aria-label="City" value={value} readOnly />,
}));
vi.mock("@/components/upload/ImageUpload", () => ({ default: () => null }));
vi.mock("@/components/upload/MultipleImageUpload", () => ({ default: () => null }));

const community: OwnerCommunity = {
  id: "community", ownerId: "owner", name: "Original Community", slug: "original",
  cityId: "Cologne", country: "Germany", description: "About us", interests: [],
  images: { cover: "https://res.cloudinary.com/veci/image/upload/v1/cover.jpg", gallery: [] },
  contact: {}, memberCount: 2, membershipPolicy: "open", moderationStatus: "approved",
  status: "active", createdAt: "2026-01-01T12:00:00.000Z", updatedAt: "2026-01-01T12:00:00.000Z",
};

function show() {
  return render(<NextIntlClientProvider locale="en" messages={messages}><ManageCommunityPage /></NextIntlClientProvider>);
}

beforeEach(() => {
  mocks.getMembershipRequests.mockResolvedValue([]);
  mocks.getMembers.mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  mocks.viewer.id = "owner";
  vi.resetAllMocks();
});

describe("Community management", () => {
  it("loads an authorized administrator's form and sends only the changed field", async () => {
    mocks.viewer.id = "admin";
    mocks.getOwner.mockResolvedValue(community);
    mocks.update.mockResolvedValue({ ...community, name: "Updated" });
    show();
    const name = await screen.findByDisplayValue("Original Community");
    fireEvent.change(name, { target: { value: "Updated" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Community updated.")).toBeVisible();
    expect(mocks.update).toHaveBeenCalledWith("community", { name: "Updated" });
    expect(mocks.getCurrentClosure).not.toHaveBeenCalled();
  });

  it("keeps the manager form and closure controls hidden when the API denies access", async () => {
    mocks.viewer.id = "member";
    mocks.getOwner.mockRejectedValue({ isAxiosError: true, response: { status: 403 } });
    show();
    expect(await screen.findByRole("alert")).toHaveTextContent("do not have permission");
    expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
    expect(mocks.getCurrentClosure).not.toHaveBeenCalled();
  });

  it("reviews a pending membership and refreshes the manager lists", async () => {
    mocks.getOwner.mockResolvedValue(community);
    mocks.getCurrentClosure.mockResolvedValue(null);
    mocks.getMembershipRequests.mockResolvedValueOnce([{ userId: "applicant", name: "Applicant", role: "member", status: "pending" }]).mockResolvedValue([]);
    mocks.manageMember.mockResolvedValue({});
    const proto = HTMLDialogElement.prototype;
    const show = Object.getOwnPropertyDescriptor(proto, "showModal");
    const close = Object.getOwnPropertyDescriptor(proto, "close");
    Object.defineProperty(proto, "showModal", { configurable: true, value(this: HTMLDialogElement) { this.setAttribute("open", ""); } });
    Object.defineProperty(proto, "close", { configurable: true, value(this: HTMLDialogElement) { this.removeAttribute("open"); } });
    try {
      render(<NextIntlClientProvider locale="en" messages={messages} timeZone="UTC"><ManageCommunityPage /></NextIntlClientProvider>);
      fireEvent.click(await screen.findByRole("button", { name: "Approve" }));
      expect(mocks.manageMember).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
      await waitFor(() => expect(mocks.manageMember).toHaveBeenCalledWith("community", "applicant", "approve"));
      expect(await screen.findByText("No pending requests.")).toBeVisible();
    } finally {
      if (show) Object.defineProperty(proto, "showModal", show); else Reflect.deleteProperty(proto, "showModal");
      if (close) Object.defineProperty(proto, "close", close); else Reflect.deleteProperty(proto, "close");
    }
  });

  it("checks a previous rejection and requires confirmation before requesting closure", async () => {
    mocks.getOwner.mockResolvedValue(community);
    mocks.getCurrentClosure.mockResolvedValue({ status: "rejected" });
    mocks.requestClosure.mockResolvedValue({ status: "pending" });
    const restore = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
    const restoreClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value(this: HTMLDialogElement) { this.setAttribute("open", ""); } });
    Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value(this: HTMLDialogElement) { this.removeAttribute("open"); } });
    try {
      show();
      expect(await screen.findByText("The platform rejected the last closure request.")).toBeVisible();
      fireEvent.click(screen.getByRole("button", { name: "Request Closure" }));
      expect(mocks.requestClosure).not.toHaveBeenCalled();
      expect(screen.getByRole("dialog")).toBeVisible();
      fireEvent.click(screen.getByRole("dialog").querySelector("button:last-child")!);
      await waitFor(() => expect(mocks.requestClosure).toHaveBeenCalledTimes(1));
      expect(await screen.findByText("Closure requested. Platform review is pending.")).toBeVisible();
      expect(screen.queryByRole("button", { name: "Request Closure" })).not.toBeInTheDocument();
    } finally {
      if (restore) Object.defineProperty(HTMLDialogElement.prototype, "showModal", restore);
      if (restoreClose) Object.defineProperty(HTMLDialogElement.prototype, "close", restoreClose);
    }
  });
});
