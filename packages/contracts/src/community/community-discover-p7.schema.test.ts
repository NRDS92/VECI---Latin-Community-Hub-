import { describe, expect, it } from "vitest";
import {
  COMMUNITY_DISCOVER_P7_MEDIA_TYPE,
  CommunityDiscoverImageResponseSchema,
  CommunityDiscoverP7ResponseSchema,
  CommunityDiscoverResponseSchema,
  PublicCommunityDiscoverP7CardSchema,
} from "../index.js";

const card = {
  type: "community", id: "c1", slug: "community", name: "Community",
  displayLocation: { cityId: "Frankfurt", country: "Germany" },
};
const asResponse = (item: unknown) => ({ success: true, data: { items: [item] } });

describe("Community Discover P7 representation", () => {
  it("preserves historical display fields and omits unavailable canonical metadata", () => {
    const unresolved = PublicCommunityDiscoverP7CardSchema.parse(card);
    expect(unresolved).toEqual(card);
    expect(Object.keys(unresolved)).not.toContain("canonicalCityId");
    expect(Object.keys(unresolved)).not.toContain("geographicScope");
  });

  it("distinguishes a reviewed canonical anchor from its display location", () => {
    const resolved = {
      ...card, canonicalCityId: "geoapify:fixture-city",
      geographicScope: { kind: "local", countryCode: "DE" },
    };
    expect(CommunityDiscoverP7ResponseSchema.parse(asResponse(resolved))).toEqual(asResponse(resolved));
    expect(COMMUNITY_DISCOVER_P7_MEDIA_TYPE).toBe("application/vnd.veci.community-discover.p7+json");
  });

  it("keeps the existing response parser strict and independent", () => {
    const { displayLocation, ...fields } = card;
    const previous = asResponse({ ...fields, ...displayLocation });
    expect(CommunityDiscoverResponseSchema.parse(previous)).toEqual(previous);
    expect(CommunityDiscoverResponseSchema.safeParse(asResponse(card)).success).toBe(false);
    expect(CommunityDiscoverP7ResponseSchema.safeParse(previous).success).toBe(false);
  });

  it("allows only public image delivery in the opted-in schema", () => {
    const imageUrl = "https://res.cloudinary.com/veci/image/upload/v1/cover.jpg";
    const extended = asResponse({ ...card, imageUrl });
    expect(CommunityDiscoverImageResponseSchema.parse(extended)).toEqual(extended);
    expect(CommunityDiscoverP7ResponseSchema.safeParse(extended).success).toBe(false);
    expect(CommunityDiscoverImageResponseSchema.safeParse(asResponse(card)).success).toBe(true);
    for (const url of [imageUrl.replace("/upload/", "/authenticated/"), imageUrl + "?signed=abc", "javascript:void(0)"]) {
      expect(CommunityDiscoverImageResponseSchema.safeParse(asResponse({ ...card, imageUrl: url })).success).toBe(false);
    }
  });

  it.each([
    { cityId: "geoapify:fixture" },
    { canonicalCityId: "Frankfurt" },
    { canonicalCityId: "geoapify:" },
    { canonicalCityId: "geoapify:" + "x".repeat(111) },
    { canonicalCityId: null },
    { geographicScope: { kind: "local", countryCode: "DE" } },
    { displayLocation: { ...card.displayLocation, coordinates: [0, 0] } },
    { displayLocation: { cityId: "Frankfurt" } },
  ])("rejects malformed or inapplicable geographic fields %j", (overrides) => {
    expect(PublicCommunityDiscoverP7CardSchema.safeParse({ ...card, ...overrides }).success).toBe(false);
  });
});
