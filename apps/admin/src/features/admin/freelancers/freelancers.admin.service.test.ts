import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "../../../lib/api";
import {
  approveFreelancer,
  blockFreelancer,
  getFreelancersForModeration,
  rejectFreelancer,
  restoreFreelancer,
} from "./freelancers.admin.service";

vi.mock("../../../lib/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));
vi.mock("@ndrs92/contracts", () => ({
  OwnerFreelancerSchema: { parse: (value: unknown) => value },
}));

const freelancer = {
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
};
const response = (data: unknown) => ({
  data,
  status: 200,
  statusText: "OK",
  headers: {},
  config: {} as never,
});

describe("Freelancer moderation API service", () => {
  beforeEach(() => vi.clearAllMocks());

  it("loads and validates the moderation list envelope", async () => {
    vi.mocked(api.get).mockResolvedValueOnce(response({ success: true, data: [freelancer] }));

    await expect(getFreelancersForModeration()).resolves.toMatchObject([{ id: "freelancer-1" }]);
    expect(api.get).toHaveBeenCalledWith("/admin/freelancers");
  });

  it.each([
    [approveFreelancer, "approve", undefined],
    [blockFreelancer, "block", undefined],
    [restoreFreelancer, "restore", undefined],
  ])("posts the %s action to its encoded endpoint", async (action, endpoint, body) => {
    vi.mocked(api.post).mockResolvedValueOnce(response({ success: true, data: freelancer }));

    await action("freelancer/1");

    expect(api.post).toHaveBeenCalledWith(`/admin/freelancers/freelancer%2F1/${endpoint}`, body);
  });

  it("sends the rejection reason", async () => {
    vi.mocked(api.post).mockResolvedValueOnce(response({ success: true, data: freelancer }));

    await rejectFreelancer("freelancer-1", "Incomplete profile");

    expect(api.post).toHaveBeenCalledWith("/admin/freelancers/freelancer-1/reject", { reason: "Incomplete profile" });
  });

  it.each([401, 403])("preserves HTTP %s authorization errors for the UI", async (status) => {
    const error = Object.assign(new Error("Request denied"), { response: { status } });
    vi.mocked(api.get).mockRejectedValueOnce(error);

    await expect(getFreelancersForModeration()).rejects.toBe(error);
  });
});
