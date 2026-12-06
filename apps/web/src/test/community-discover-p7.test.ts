import { afterEach, describe, expect, it, vi } from "vitest";
import { COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE, COMMUNITY_DISCOVER_P7_MEDIA_TYPE } from "@ndrs92/contracts";
import { CommunityDiscoverError, fetchCommunityDiscover } from "@/features/discover/communityDiscover.service";
import { communityDiscoverCities } from "@/features/discover/communityDiscoverCities";

const card = {
  type: "community", id: "club-1", slug: "futbol-latino", name: "Fútbol Latino Köln",
  displayLocation: { cityId: "Köln", country: "Germany" },
  canonicalCityId: communityDiscoverCities[0].canonicalCityId,
  categoryId: "sports",
};
const base = "http://127.0.0.1:5317/api/v1";

function response(items: unknown[], type = COMMUNITY_DISCOVER_P7_MEDIA_TYPE) {
  return new Response(JSON.stringify({ success: true, data: { items, nextCursor: "v1.fixture" } }), {
    headers: { "content-type": type },
  });
}

function setup(reply: Response) {
  vi.stubEnv("NEXT_PUBLIC_API_URL", base);
  const fetchMock = vi.fn().mockResolvedValue(reply);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Community Discover P7 transport", () => {
  it("passes exact filter values, cursor, Accept and abort signal to the isolated endpoint", async () => {
    const fetchMock = setup(response([card]));
    const signal = new AbortController().signal;

    await expect(fetchCommunityDiscover({
      cityId: card.canonicalCityId, categoryId: "sports", scopeKind: "local", search: "futbol [",
    }, "v1.previous", signal)).resolves.toEqual({ items: [card], nextCursor: "v1.fixture" });

    const [requestUrl, options] = fetchMock.mock.calls[0];
    const url = new URL(requestUrl);
    expect(url.origin + url.pathname).toBe(base + "/communities/v2/discover");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      cityId: card.canonicalCityId, categoryId: "sports", scopeKind: "local",
      search: "futbol [", cursor: "v1.previous", limit: "20",
    });
    expect(options).toEqual({ headers: { Accept: COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE + ", " + COMMUNITY_DISCOVER_P7_MEDIA_TYPE + ";q=0.9" }, signal });
  });

  it("uses the negotiated image representation while accepting the existing P7 fallback", async () => {
    const imageUrl = "https://res.cloudinary.com/veci/image/upload/v1/cover.jpg";
    const extended = { ...card, imageUrl };
    setup(response([extended], COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE));
    await expect(fetchCommunityDiscover({}, undefined, new AbortController().signal))
      .resolves.toEqual({ items: [extended], nextCursor: "v1.fixture" });
  });

  it("accepts unresolved metadata without filling in a scope or canonical city", async () => {
    const { canonicalCityId: unused, ...unresolved } = card;
    expect(unused).toBeDefined();
    setup(response([unresolved]));
    await expect(fetchCommunityDiscover({}, undefined, new AbortController().signal))
      .resolves.toEqual({ items: [unresolved], nextCursor: "v1.fixture" });
  });

  it("rejects a response with private fields even when it uses the P7 media type", async () => {
    setup(response([{ ...card, contact: { email: "private@example.test" } }]));
    await expect(fetchCommunityDiscover({}, undefined, new AbortController().signal)).rejects.toThrow();
  });

  it("rejects the legacy representation", async () => {
    setup(response([card], "application/json"));
    await expect(fetchCommunityDiscover({}, undefined, new AbortController().signal))
      .rejects.toThrow("Unexpected Community Discover representation");
  });

  it("keeps a reconciliation 503 distinct from an empty successful page", async () => {
    setup(new Response(JSON.stringify({ success: false, code: "COMMUNITY_REFERENCE_DATA_UNAVAILABLE" }), { status: 503 }));
    await expect(fetchCommunityDiscover({}, undefined, new AbortController().signal))
      .rejects.toEqual(new CommunityDiscoverError(503));
  });
});
