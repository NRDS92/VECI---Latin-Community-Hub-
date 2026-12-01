import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMock = vi.hoisted(() => ({ post: vi.fn(), patch: vi.fn(), get: vi.fn() }));
vi.mock("@/lib/api", () => ({ default: apiMock }));

import api from "@/lib/api";
import { freelancerService } from "@/features/freelancers/freelancer.service";
import type { CreateFreelancerRequest } from "@ndrs92/contracts";

const request: CreateFreelancerRequest = { displayName: "Ana Services", headline: "Home repairs", description: "Repairs by appointment.", category: "home_services", services: ["Repairs"], cityId: "Cologne", country: "Germany", serviceModes: ["at_home"], images: { profile: "https://cdn.example.test/profile.jpg" } };
const owner = { id: "freelancer-1", slug: "ana-services", ...request, specialties: [], languages: [], serviceArea: [], images: { ...request.images, gallery: [] }, contact: {}, createdAt: "2026-11-27T10:00:00.000Z", updatedAt: "2026-11-27T10:00:00.000Z", ownerId: "owner-1", moderationStatus: "pending", status: "active" };

describe("freelancerService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("validates Create and parses the owner response", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { success: true, data: owner } } as never);
    await expect(freelancerService.create(request)).resolves.toMatchObject({ id: "freelancer-1", moderationStatus: "pending" });
    expect(api.post).toHaveBeenCalledWith("/freelancers", expect.objectContaining({ displayName: request.displayName, specialties: [], serviceArea: [], languages: [] }));
  });

  it("validates Update and rejects empty updates before HTTP", async () => {
    await expect(freelancerService.update("freelancer-1", {})).rejects.toThrow();
    expect(api.patch).not.toHaveBeenCalled();
    vi.mocked(api.patch).mockResolvedValue({ data: { success: true, data: { ...owner, headline: "Updated" } } } as never);
    await expect(freelancerService.update("freelancer-1", { headline: "Updated" })).resolves.toMatchObject({ headline: "Updated" });
    expect(api.patch).toHaveBeenCalledWith("/freelancers/freelancer-1", { headline: "Updated" });
  });
});
