import { api } from "../../../api/clients";
import type { CreateFreelancerRequest } from "@ndrs92/contracts";
import { createFreelancer } from "./freelancer.api";

jest.mock("../../../api/clients", () => ({ api: { post: jest.fn(), patch: jest.fn(), get: jest.fn() } }));

const request: CreateFreelancerRequest = {
  displayName: "Ana Services", headline: "Independent home services", description: "Repairs and maintenance.",
  category: "home_services", services: ["Home repairs"], cityId: "Cologne", country: "Germany", serviceModes: ["at_home"],
  images: { profile: "https://cdn.example.test/profile.jpg" },
};
const ownerDto = {
  id: "freelancer-1", slug: "ana-services", displayName: request.displayName, headline: request.headline, description: request.description,
  category: request.category, specialties: [], services: request.services, languages: [], cityId: request.cityId, country: request.country,
  serviceArea: [], serviceModes: ["at_home"], images: { ...request.images, gallery: [] }, contact: {}, createdAt: "2026-11-27T10:00:00.000Z",
  ownerId: "owner-1", moderationStatus: "pending", status: "active", updatedAt: "2026-11-27T10:00:00.000Z",
};

describe("Freelancer API client", () => {
  beforeEach(() => jest.clearAllMocks());

  it("validates Create payload and parses the owner response", async () => {
    (api.post as jest.Mock).mockResolvedValue({ data: { success: true, data: ownerDto } });
    await expect(createFreelancer(request)).resolves.toMatchObject({ id: "freelancer-1", moderationStatus: "pending" });
    expect(api.post).toHaveBeenCalledWith("/freelancers", expect.objectContaining({ displayName: "Ana Services", specialties: [], languages: [], serviceArea: [] }));
  });

  it("rejects invalid inputs before issuing an HTTP request", async () => {
    await expect(createFreelancer({ ...request, images: { profile: "not-a-url" } } as never)).rejects.toThrow();
    expect(api.post).not.toHaveBeenCalled();
  });
});
