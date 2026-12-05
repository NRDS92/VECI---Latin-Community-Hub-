import { describe, expect, it } from "vitest";
import {
  CommunityGeographicScopeSchema,
  CreateCommunityFoundationRequestSchema,
  CreateCommunityRequestSchema,
  OwnerCommunityFoundationResponseSchema,
  OwnerCommunityFoundationSchema,
  OwnerCommunitySchema,
  PublicCommunityFoundationResponseSchema,
  PublicCommunityFoundationSchema,
  PublicCommunitySchema,
  UpdateCommunityFoundationRequestSchema,
  UpdateCommunityRequestSchema,
} from "../index.js";

const createFixture = {
  name: "City Readers",
  description: "A reading group based in Berlin.",
  cityId: "berlin",
  country: "Germany",
  membershipPolicy: "open",
} as const;

const legacyPublic = {
  id: "community-1",
  slug: "city-readers",
  name: createFixture.name,
  description: createFixture.description,
  interests: [],
  cityId: createFixture.cityId,
  country: createFixture.country,
  contact: {},
  images: { gallery: [] },
  memberCount: 1,
  createdAt: "2026-01-01T00:00:00.000Z",
};

const legacyOwner = {
  ...legacyPublic,
  ownerId: "user-1",
  membershipPolicy: "open",
  moderationStatus: "pending",
  status: "active",
  updatedAt: legacyPublic.createdAt,
} as const;

const scope = { kind: "national", countryCode: "DE" } as const;

describe("Community Foundation request compatibility", () => {
  it("preserves legacy creates, patches and defaults without adding Foundation classifications", () => {
    const expected = { ...createFixture, interests: [] };
    expect(CreateCommunityRequestSchema.parse(createFixture)).toEqual(expected);
    expect(CreateCommunityFoundationRequestSchema.parse(createFixture)).toEqual(expected);
    const patch = { cityId: "hamburg", images: { cover: "https://example.test/cover.png" } };
    expect(UpdateCommunityRequestSchema.parse(patch)).toEqual(patch);
    expect(UpdateCommunityFoundationRequestSchema.parse(patch)).toEqual(patch);
  });

  it("keeps Foundation metadata exclusive to the opt-in shape", () => {
    const metadata = { geographicScope: scope, categoryId: "fixture-category" };
    expect(CreateCommunityFoundationRequestSchema.parse({ ...createFixture, ...metadata }))
      .toEqual({ ...createFixture, ...metadata, interests: [] });
    expect(UpdateCommunityFoundationRequestSchema.parse(metadata)).toEqual(metadata);
    expect(CreateCommunityRequestSchema.safeParse({ ...createFixture, ...metadata }).success).toBe(false);
    expect(UpdateCommunityRequestSchema.safeParse(metadata).success).toBe(false);
  });

  it("permits explicit clears only in the opt-in patch and requires a defined change", () => {
    const clear = { categoryId: null, geographicScope: null };
    expect(UpdateCommunityFoundationRequestSchema.parse(clear)).toEqual(clear);
    expect(UpdateCommunityFoundationRequestSchema.safeParse({}).success).toBe(false);
    expect(UpdateCommunityFoundationRequestSchema.safeParse({ geographicScope: undefined }).success).toBe(false);
    expect(UpdateCommunityRequestSchema.safeParse(clear).success).toBe(false);
    expect(CreateCommunityFoundationRequestSchema.safeParse({ ...createFixture, ...clear }).success).toBe(false);
  });

  it.each([{ ownerId: "user-2" }, { memberCount: 4 }, { slug: "replacement" },
    { summary: "Client summary" }, { moderationStatus: "approved" },
    { geographyNeedsReconciliation: true }, { parentCommunityId: "community-2" }])(
    "rejects server-owned and out-of-scope input %j",
    (fields) => {
      expect(CreateCommunityFoundationRequestSchema.safeParse({ ...createFixture, ...fields }).success).toBe(false);
      expect(UpdateCommunityFoundationRequestSchema.safeParse({ name: "Updated", ...fields }).success).toBe(false);
    },
  );

  it("retains required anchors and bounds optional category identifiers", () => {
    expect(CreateCommunityFoundationRequestSchema.safeParse({
      ...createFixture, cityId: undefined, geographicScope: scope,
    }).success).toBe(false);
    for (const categoryId of [" ", "x".repeat(121)]) {
      expect(UpdateCommunityFoundationRequestSchema.safeParse({ categoryId }).success).toBe(false);
    }
  });
});

describe("Community geographic scope", () => {
  it.each([
    [{ kind: "local", countryCode: " de " }, { kind: "local", countryCode: "DE" }],
    [{ kind: "national", countryCode: "fr" }, { kind: "national", countryCode: "FR" }],
    [{ kind: "regional", countryCode: "de", subdivisionCode: " DE-BE " },
      { kind: "regional", countryCode: "DE", subdivisionCode: "DE-BE" }],
    [{ kind: "international", countryCodes: ["de ", "FR"] },
      { kind: "international", countryCodes: ["DE", "FR"] }],
  ])("normalizes the opted-in shape %j", (input, expected) => {
    expect(CommunityGeographicScopeSchema.parse(input)).toEqual(expected);
    expect(UpdateCommunityFoundationRequestSchema.parse({ geographicScope: input }).geographicScope).toEqual(expected);
  });

  it.each([
    { kind: "local" },
    { kind: "local", countryCode: "DE", cityId: "duplicate-anchor" },
    { kind: "regional", countryCode: "DE" },
    { kind: "regional", countryCode: "DE", subdivisionCode: " " },
    { kind: "national", countryCode: "DE", subdivisionCode: "DE-BE" },
    { kind: "national", countryCode: "DEU" },
    { kind: "national", countryCode: "ß" },
    { kind: "international", countryCodes: ["DE"] },
    { kind: "international", countryCodes: ["de", " DE "] },
    { kind: "international", countryCodes: ["DE", "FR"], countryCode: "DE" },
    { kind: "international", worldwide: true },
    { kind: "LOCAL", countryCode: "DE" },
  ])("rejects malformed or contradictory combinations %j", (input) => {
    expect(CommunityGeographicScopeSchema.safeParse(input).success).toBe(false);
    expect(CreateCommunityFoundationRequestSchema.safeParse({
      ...createFixture, geographicScope: input,
    }).success).toBe(false);
  });
});

describe("Community Foundation response compatibility", () => {
  it("parses legacy projections with or without Foundation metadata stored behind them", () => {
    expect(PublicCommunitySchema.parse(legacyPublic)).toEqual(legacyPublic);
    expect(OwnerCommunitySchema.parse(legacyOwner)).toEqual(legacyOwner);
    expect(PublicCommunityFoundationSchema.parse(legacyPublic)).toEqual(legacyPublic);
    expect(OwnerCommunityFoundationSchema.parse(legacyOwner)).toEqual(legacyOwner);

    const foundation = { geographicScope: scope, categoryId: "fixture-category", summary: "Berlin readers" };
    const newPublic = { ...legacyPublic, ...foundation };
    const newOwner = { ...legacyOwner, ...foundation };
    expect(PublicCommunityFoundationResponseSchema.parse({ success: true, data: newPublic }).data).toEqual(newPublic);
    expect(OwnerCommunityFoundationResponseSchema.parse({ success: true, data: newOwner }).data).toEqual(newOwner);
    expect(PublicCommunitySchema.safeParse(newPublic).success).toBe(false);
    expect(OwnerCommunitySchema.safeParse(newOwner).success).toBe(false);
  });

  it("exposes reconciliation only to managers and omits unverified effective scope", () => {
    const inconsistent = { ...legacyOwner, geographyNeedsReconciliation: true };
    expect(OwnerCommunityFoundationSchema.parse(inconsistent)).toEqual(inconsistent);
    expect(OwnerCommunityFoundationSchema.safeParse({ ...inconsistent, geographicScope: scope }).success).toBe(false);
    expect(PublicCommunityFoundationSchema.safeParse({ ...legacyPublic, geographyNeedsReconciliation: true }).success).toBe(false);
    expect(PublicCommunityFoundationSchema.safeParse(legacyOwner).success).toBe(false);
  });

  it("allows only a bounded summary backed by a description", () => {
    for (const summary of [" ", "x".repeat(161)]) {
      expect(PublicCommunityFoundationSchema.safeParse({ ...legacyPublic, summary }).success).toBe(false);
    }
    expect(PublicCommunityFoundationSchema.safeParse({
      ...legacyPublic, description: " ", summary: "Unavailable source",
    }).success).toBe(false);
  });
});
