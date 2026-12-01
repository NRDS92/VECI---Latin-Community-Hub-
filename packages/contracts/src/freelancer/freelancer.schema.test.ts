import { describe, expect, it } from "vitest";
import {
  CreateFreelancerRequestSchema,
  OwnerFreelancerSchema,
  PublicFreelancerSchema,
  PublicFreelancerResponseSchema,
  PublicFreelancersResponseSchema,
  UpdateFreelancerRequestSchema,
} from "./freelancer.schema.js";

const create = {
  displayName: "María García",
  headline: "Independent bicycle mechanic",
  description: "Repairs and maintenance by appointment.",
  category: "repair" as const,
  services: ["Bicycle repair"],
  cityId: "cologne",
  country: "Germany",
  serviceModes: ["mobile"] as const,
  images: { profile: "https://cdn.example.test/profile.jpg" },
};

const dto = {
  id: "freelancer-1", slug: "maria-garcia", ...create,
  specialties: [], languages: [], serviceArea: [], images: { ...create.images, gallery: [] },
  contact: {}, createdAt: "2026-11-27T10:00:00.000Z",
};

describe("Freelancer contracts", () => {
  it("accepts a minimum create payload and applies only create defaults", () => {
    const parsed = CreateFreelancerRequestSchema.parse(create);
    expect(parsed.specialties).toEqual([]);
    expect(parsed.serviceArea).toEqual([]);
    expect(parsed.images.gallery).toEqual([]);
  });

  it("accepts optional pricing and public contact fields", () => {
    expect(CreateFreelancerRequestSchema.parse({
      ...create,
      pricing: { type: "range", currency: "EUR", minAmount: 20, maxAmount: 50 },
      contact: { email: "public@example.test", website: "https://maria.example.test" },
    })).toMatchObject({ pricing: { type: "range" }, contact: { email: "public@example.test" } });
  });

  it.each([
    [{ ...create, displayName: "x" }],
    [{ ...create, services: [] }],
    [{ ...create, serviceModes: [] }],
    [{ ...create, images: { profile: "not-a-url" } }],
    [{ ...create, ownerId: "forbidden" }],
    [{ ...create, pricing: { type: "range", currency: "EUR", minAmount: 60, maxAmount: 20 } }],
  ])("rejects invalid or private create fields", (input) => {
    expect(CreateFreelancerRequestSchema.safeParse(input).success).toBe(false);
  });

  it("preserves omitted fields on partial update and rejects an empty update", () => {
    expect(UpdateFreelancerRequestSchema.parse({ headline: "Updated headline" })).toEqual({ headline: "Updated headline" });
    expect(UpdateFreelancerRequestSchema.safeParse({}).success).toBe(false);
  });

  it("allows partial nested updates without inserting defaults", () => {
    expect(UpdateFreelancerRequestSchema.parse({ images: { cover: "https://cdn.example.test/cover.jpg" }, contact: { whatsapp: "+491234567" } })).toEqual({
      images: { cover: "https://cdn.example.test/cover.jpg" }, contact: { whatsapp: "+491234567" },
    });
  });

  it("allows intentional clearing of optional nested values while preserving omission", () => {
    expect(UpdateFreelancerRequestSchema.parse({ headline: "Updated" })).toEqual({ headline: "Updated" });
    expect(UpdateFreelancerRequestSchema.parse({ images: { cover: null }, contact: { email: null }, pricing: null })).toEqual({
      images: { cover: null }, contact: { email: null }, pricing: null,
    });
  });

  it("keeps public DTO free of owner and moderation data", () => {
    expect(PublicFreelancerSchema.parse(dto)).not.toHaveProperty("ownerId");
    expect(PublicFreelancerSchema.safeParse({ ...dto, ownerId: "owner-1" }).success).toBe(false);
  });

  it("requires owner state in the owner DTO", () => {
    expect(OwnerFreelancerSchema.safeParse({ ...dto, ownerId: "owner-1", moderationStatus: "pending", status: "active", updatedAt: dto.createdAt }).success).toBe(true);
  });

  it("matches the actual public single and paginated Discovery response envelopes", () => {
    expect(PublicFreelancerResponseSchema.parse({ success: true, data: dto }).data).toEqual(dto);
    expect(PublicFreelancersResponseSchema.parse({ success: true, data: { items: [dto], page: 1, hasMore: false } }).data.items).toEqual([dto]);
  });
});
