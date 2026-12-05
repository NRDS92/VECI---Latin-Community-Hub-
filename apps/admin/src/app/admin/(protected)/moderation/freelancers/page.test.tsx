import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import type { OwnerFreelancer } from "@ndrs92/contracts";
import FreelancersModerationPage from "./page";
import {
  approveFreelancer,
  blockFreelancer,
  getFreelancersForModeration,
  rejectFreelancer,
  restoreFreelancer,
} from "../../../../../features/admin/freelancers/freelancers.admin.service";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("../../../../../features/admin/freelancers/freelancers.admin.service", () => ({
  approveFreelancer: vi.fn(),
  blockFreelancer: vi.fn(),
  getFreelancersForModeration: vi.fn(),
  rejectFreelancer: vi.fn(),
  restoreFreelancer: vi.fn(),
}));

const makeFreelancer = (overrides: Partial<OwnerFreelancer> = {}): OwnerFreelancer => ({
  id: "freelancer-1",
  slug: "ana-ruiz",
  displayName: "Ana Ruiz",
  headline: "Spanish tutor",
  description: "Spanish lessons for adults.",
  category: "education_tutoring",
  specialties: [],
  services: ["Spanish lessons"],
  languages: ["Spanish"],
  cityId: "cologne",
  country: "Germany",
  serviceArea: [],
  serviceModes: ["online"],
  images: { profile: "https://example.com/ana.jpg", gallery: [] },
  contact: {},
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ownerId: "owner-1",
  moderationStatus: "pending",
  status: "active",
  ...overrides,
});

const pending = makeFreelancer();
const approved = makeFreelancer({ moderationStatus: "approved" });
const rejected = makeFreelancer({ moderationStatus: "rejected", moderationReason: "Incomplete profile" });
const blocked = makeFreelancer({ moderationStatus: "approved", status: "blocked" });
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => { resolve = resolvePromise; });
  return { promise, resolve };
};

describe("Freelancer moderation page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getFreelancersForModeration).mockResolvedValue([pending]);
    vi.mocked(approveFreelancer).mockResolvedValue(approved);
    vi.mocked(rejectFreelancer).mockResolvedValue(rejected);
    vi.mocked(blockFreelancer).mockResolvedValue(blocked);
    vi.mocked(restoreFreelancer).mockResolvedValue(approved);
  });
  afterEach(() => cleanup());

  it("shows loading and then the moderation list", async () => {
    const request = deferred<OwnerFreelancer[]>();
    vi.mocked(getFreelancersForModeration).mockReturnValueOnce(request.promise);
    render(<FreelancersModerationPage />);

    expect(screen.getByText("Loading Freelancer profiles…")).toBeTruthy();
    request.resolve([pending]);
    expect(await screen.findByText("Ana Ruiz")).toBeTruthy();
  });

  it("shows an error when the list request fails", async () => {
    vi.mocked(getFreelancersForModeration).mockRejectedValueOnce(new Error("offline"));
    render(<FreelancersModerationPage />);

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Unable to load Freelancer profiles."));
  });

  it("approves and refetches the list", async () => {
    vi.mocked(getFreelancersForModeration)
      .mockResolvedValueOnce([pending])
      .mockResolvedValueOnce([approved]);
    render(<FreelancersModerationPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Approve & publish" }));

    await waitFor(() => expect(getFreelancersForModeration).toHaveBeenCalledTimes(2));
    expect(approveFreelancer).toHaveBeenCalledWith("freelancer-1");
    expect(await screen.findByText("approved")).toBeTruthy();
    expect(toast.success).toHaveBeenCalledWith("Freelancer approved.");
  });

  it("submits a trimmed rejection reason and refetches", async () => {
    vi.mocked(getFreelancersForModeration)
      .mockResolvedValueOnce([pending])
      .mockResolvedValueOnce([rejected]);
    render(<FreelancersModerationPage />);

    fireEvent.change(await screen.findByLabelText("Rejection reason for Ana Ruiz"), { target: { value: "  Incomplete profile  " } });
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));

    await waitFor(() => expect(getFreelancersForModeration).toHaveBeenCalledTimes(2));
    expect(rejectFreelancer).toHaveBeenCalledWith("freelancer-1", "Incomplete profile");
    expect(await screen.findByText("rejected")).toBeTruthy();
  });

  it("blocks and restores a Freelancer with a refetch after each action", async () => {
    vi.mocked(getFreelancersForModeration)
      .mockResolvedValueOnce([approved])
      .mockResolvedValueOnce([blocked])
      .mockResolvedValueOnce([approved]);
    render(<FreelancersModerationPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Block" }));
    fireEvent.click(await screen.findByRole("button", { name: "Restore" }));

    await waitFor(() => expect(getFreelancersForModeration).toHaveBeenCalledTimes(3));
    expect(blockFreelancer).toHaveBeenCalledWith("freelancer-1");
    expect(restoreFreelancer).toHaveBeenCalledWith("freelancer-1");
    expect(toast.success).toHaveBeenLastCalledWith("Freelancer restored.");
  });

  it("prevents repeated approval submissions while the request is pending", async () => {
    const request = deferred<OwnerFreelancer>();
    vi.mocked(approveFreelancer).mockReturnValueOnce(request.promise);
    render(<FreelancersModerationPage />);

    const button = await screen.findByRole("button", { name: "Approve & publish" }) as HTMLButtonElement;
    fireEvent.click(button);
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(approveFreelancer).toHaveBeenCalledTimes(1);

    request.resolve(approved);
    await waitFor(() => expect(getFreelancersForModeration).toHaveBeenCalledTimes(2));
  });

  it.each([401, 403])("shows an authorization failure for HTTP %s and does not refetch", async (status) => {
    const error = Object.assign(new Error("Request denied"), { response: { status } });
    vi.mocked(approveFreelancer).mockRejectedValueOnce(error);
    render(<FreelancersModerationPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Approve & publish" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Unable to approve this Freelancer."));
    expect(getFreelancersForModeration).toHaveBeenCalledTimes(1);
  });
});
