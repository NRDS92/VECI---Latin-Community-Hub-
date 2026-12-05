import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMock = vi.hoisted(() => ({ post: vi.fn(), patch: vi.fn(), get: vi.fn(), delete: vi.fn() }));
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

  it("deletes an owner profile through the authenticated API client and accepts a 204 response", async () => {
    vi.mocked(api.delete).mockResolvedValue({ status: 204, data: undefined } as never);
    await expect(freelancerService.delete("freelancer/one")).resolves.toBeUndefined();
    expect(api.delete).toHaveBeenCalledWith("/freelancers/freelancer%2Fone");
  });

  it.each([401, 403, 404, undefined])("propagates delete failures without hiding status %s", async (status) => {
    const failure = status === undefined ? new Error("offline") : { response: { status } };
    vi.mocked(api.delete).mockRejectedValue(failure);
    await expect(freelancerService.delete("freelancer-1")).rejects.toBe(failure);
  });

  it("does not cache public Freelancer detail fetches", async () => {
    const originalFetch = globalThis.fetch;
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 404 });
    globalThis.fetch = fetchMock;
    try {
      await expect(freelancerService.publicBySlug("ana professional")).rejects.toThrow("(404)");
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/public/content/ana%20professional"),
        { cache: "no-store" },
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
