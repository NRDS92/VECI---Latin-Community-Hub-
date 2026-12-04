import { describe, expect, it } from "vitest";
import {
  CommunityDiscoverCategorySchema,
  CommunityDiscoverCursorSchema,
  CommunityDiscoverErrorResponseSchema,
  CommunityDiscoverPageSchema,
  CommunityDiscoverQuerySchema,
  CommunityDiscoverResponseSchema,
  PublicCommunityDiscoverCardSchema,
  normalizeCommunityDiscoverSearch,
} from "./community-discover.schema.js";

const card = { type: "community", id: "c1", slug: "futbol-latino", name: "Fútbol Latino Köln",
  cityId: "geoapify:fixture-city", country: "Germany" };

describe("Community Discover query", () => {
  it("defaults only the limit and accepts combined scalar filters", () => {
    expect(CommunityDiscoverQuerySchema.parse({})).toEqual({ limit: 20 });
    expect(CommunityDiscoverQuerySchema.parse({
      cityId: "geoapify:fixture-city", categoryId: "sports", scopeKind: "local",
      search: "  FUTBOL  ", limit: "50", cursor: "v1.fixture",
    })).toEqual({
      cityId: "geoapify:fixture-city", categoryId: "sports", scopeKind: "local",
      search: "FUTBOL", limit: 50, cursor: "v1.fixture",
    });
    expect(CommunityDiscoverQuerySchema.parse({ limit: 1 }).limit).toBe(1);
    expect(CommunityDiscoverCategorySchema.options).toEqual([
      "sports", "culture", "social", "identity", "business", "professional", "education", "support", "hobbies", "other",
    ]);
  });

  it.each([
    { cityId: ["a", "b"] }, { cityId: " " }, { cityId: "x".repeat(121) },
    { categoryId: "retired" }, { categoryId: "Culture" }, { categoryId: { $eq: "sports" } },
    { scopeKind: "worldwide" }, { scopeKind: ["local"] }, { search: null },
    { search: "x".repeat(121) }, { search: "   " }, { search: "\u0301" },
    { limit: "" }, { limit: "01" }, { limit: "1.5" }, { limit: 51 }, { limit: 0 }, { limit: true },
    { limit: ["1"] }, { cursor: ["x"] }, { type: "all" }, { date: "2026-12-03" }, { lat: 1 },
  ])("rejects invalid or out-of-scope query %j", (query) => {
    expect(CommunityDiscoverQuerySchema.safeParse(query).success).toBe(false);
  });

  it.each([
    ["futbol", "Fútbol Latino Köln", true], ["FUTBOL", "Fútbol Latino Köln", true],
    ["musica", "Música Latina Berlín", true], ["koln", "Köln Latino", true],
    ["latin", "Latin Creatives Berlin", true], ["latino", "Fútbol Latino Köln", false],
    ["koeln", "Köln Latino", false], ["strasse", "Straße Berlin", false],
    ["a.*", "Arts Berlin", false],
  ])("folds %s and %s for literal prefix checks", (query, name, matches) => {
    expect(normalizeCommunityDiscoverSearch(name).startsWith(normalizeCommunityDiscoverSearch(query))).toBe(matches);
  });
});

describe("Community Discover wire responses", () => {
  it("preserves omission of optional metadata", () => {
    expect(PublicCommunityDiscoverCardSchema.parse(card)).toEqual(card);
  });

  it.each([
    { kind: "local", countryCode: "DE" },
    { kind: "regional", countryCode: "DE", subdivisionCode: "DE-NW" },
    { kind: "national", countryCode: "ES" },
    { kind: "international", countryCodes: ["DE", "ES"] },
  ])("accepts Foundation geography %j and a public summary", (scope) => {
    const enriched = { ...card, categoryId: "sports", geographicScope: scope, summary: "Local football group" };
    expect(PublicCommunityDiscoverCardSchema.parse(enriched)).toEqual(enriched);
  });

  it.each([
    { type: "event" }, { categoryId: "stale" }, { categoryId: null }, { geographicScope: null },
    { geographicScope: { kind: "international", countryCodes: ["DE", "de"] } },
    { summary: null }, { summary: "x".repeat(161) }, { country: undefined }, { cityId: undefined },
    { description: "full description" }, { images: {} }, { contact: {} }, { memberCount: 2 },
    { membershipStatus: "active" }, { interests: [] }, { posts: [] }, { moderation: {} }, { verifiedAnchor: {} },
  ])("rejects out-of-contract card fields %j", (fields) => {
    expect(PublicCommunityDiscoverCardSchema.safeParse({ ...card, ...fields }).success).toBe(false);
  });

  it("accepts terminal pages and opaque continuations", () => {
    expect(CommunityDiscoverResponseSchema.parse({ success: true, data: { items: [] } })).toEqual({
      success: true, data: { items: [] },
    });
    expect(CommunityDiscoverPageSchema.parse({ items: [card], nextCursor: "v1.marker" }).nextCursor).toBe("v1.marker");
    expect(CommunityDiscoverPageSchema.safeParse({ items: Array(51).fill(card) }).success).toBe(false);
    expect(CommunityDiscoverPageSchema.safeParse({ items: [], total: 0 }).success).toBe(false);
  });

  it.each(["", "a b", "a/b", "x".repeat(513), null, ["token"]])("rejects malformed transport cursor %j", (cursor) => {
    expect(CommunityDiscoverCursorSchema.safeParse(cursor).success).toBe(false);
  });

  it.each([
    ["VALIDATION_ERROR", "Invalid request data"],
    ["INVALID_CURSOR", "Invalid Community cursor"],
    ["COMMUNITY_REFERENCE_DATA_UNAVAILABLE", "Community reference data is unavailable"],
    ["INTERNAL_ERROR", "Internal server error"],
  ])("matches the existing error envelope for %s", (code, message) => {
    const response = { success: false, code, message };
    expect(CommunityDiscoverErrorResponseSchema.parse(response)).toEqual(response);
    expect(CommunityDiscoverResponseSchema.safeParse(response).success).toBe(false);
    expect(CommunityDiscoverErrorResponseSchema.safeParse({ ...response, details: {} }).success).toBe(false);
  });
});
