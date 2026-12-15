import axios from "axios";
import { InfiniteQueryObserver, QueryClient } from "@tanstack/react-query";
import { COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE, type PublicCommunityDiscoverP7Card } from "@ndrs92/contracts";
import { communityDiscoverError, fetchCommunityDiscover } from "./communityDiscover.api";
import { communityCityOptions, communityLocale } from "./communityDiscover.copy";
import {
  communityDiscoverKey, communityDiscoverOptions, communityDiscoverPath, communityDisplayLocation,
  uniqueCommunityCards,
} from "./useCommunityDiscover";

jest.mock("axios", () => ({
  create: jest.fn(() => ({ get: jest.fn() })),
  isAxiosError: (error: { isAxiosError?: boolean } | null) => error?.isAxiosError === true,
}));

const get = jest.mocked(axios.create).mock.results[0].value.get as jest.Mock;
const card: PublicCommunityDiscoverP7Card = {
  type: "community", id: "fixture-1", slug: "futbol-koeln", name: "Fútbol Köln",
  canonicalCityId: "geoapify:fixture-koeln",
  displayLocation: { cityId: "Köln", country: "Germany" },
  categoryId: "sports", geographicScope: { kind: "local", countryCode: "DE" },
};
const payload = (items: unknown[], nextCursor?: string) => ({
  headers: { "content-type": COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE + "; charset=utf-8" },
  data: { success: true, data: { items, ...(nextCursor ? { nextCursor } : {}) } },
});

beforeEach(() => get.mockReset());

it("negotiates and strictly parses P7 through the public Community route", async () => {
  const withImage = { ...card, imageUrl: "https://res.cloudinary.com/veci/image/upload/v1/community.jpg" };
  get.mockResolvedValue(payload([withImage], "cursor-1"));
  const signal = new AbortController().signal;
  const filters = { cityId: card.canonicalCityId, scopeKind: "local", categoryId: "sports", search: "FÚTBOL [" } as const;
  await expect(fetchCommunityDiscover(filters, "cursor", signal)).resolves.toEqual({ items: [withImage], nextCursor: "cursor-1" });
  expect(get).toHaveBeenCalledWith("/communities/v2/discover", {
    headers: { Accept: COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE }, params: { ...filters, cursor: "cursor" }, signal,
  });

  get.mockResolvedValue(payload([{ ...card, contact: "private" }]));
  await expect(fetchCommunityDiscover({})).rejects.toThrow();
  get.mockResolvedValue(payload([{ ...card, canonicalCityId: undefined, geographicScope: card.geographicScope }]));
  await expect(fetchCommunityDiscover({})).rejects.toThrow();
});

it("treats a successful default JSON response as P7 unavailable", async () => {
  get.mockResolvedValue({ ...payload([card]), headers: { "content-type": "application/json" } });
  await expect(fetchCommunityDiscover({}).catch(communityDiscoverError)).resolves.toBe("unavailable");
});

it("distinguishes reconciliation and unavailable endpoints from a failed request", () => {
  expect(communityDiscoverError({ isAxiosError: true, response: { status: 503 } })).toBe("reconciling");
  expect(communityDiscoverError({ isAxiosError: true, response: { status: 404 } })).toBe("unavailable");
  expect(communityDiscoverError({ isAxiosError: true, response: { status: 500 } })).toBe("failed");
});

it("continues only with the current filter cursor and resets paging when filters change", async () => {
  const client = new QueryClient();
  const original = communityDiscoverOptions({ search: "Fútbol" });
  const observer = new InfiniteQueryObserver(client, original);
  get.mockResolvedValueOnce(payload([card], "first-cursor"))
    .mockResolvedValueOnce(payload([{ ...card, id: "fixture-2" }]));
  try {
    await observer.refetch();
    await observer.fetchNextPage();
    expect(get.mock.calls.map((call) => call[1].params)).toEqual([
      { search: "Fútbol", cursor: undefined }, { search: "Fútbol", cursor: "first-cursor" },
    ]);
    expect(observer.getCurrentResult().hasNextPage).toBe(false);
    expect(communityDiscoverKey({ search: " FÚTBOL " })).toEqual(original.queryKey);
    get.mockResolvedValueOnce(payload([]));
    await client.fetchInfiniteQuery(communityDiscoverOptions({ search: "Fútbol", categoryId: "culture" }));
    expect(get.mock.lastCall?.[1].params).toEqual({ search: "Fútbol", categoryId: "culture", cursor: undefined });
  } finally {
    observer.destroy();
    client.clear();
  }
});

it("deduplicates ordered cards, omits unresolved location, and uses the public slug", () => {
  expect(uniqueCommunityCards([{ items: [card] }, { items: [card, { ...card, id: "fixture-2" }] }]).map(({ id }) => id))
    .toEqual(["fixture-1", "fixture-2"]);
  expect(communityDisplayLocation(card)).toBe("Köln, Germany");
  expect(communityDisplayLocation({ ...card, canonicalCityId: undefined })).toBeUndefined();
  expect(communityDisplayLocation({ ...card, displayLocation: { cityId: "geoapify:fixture-koeln", country: "DE" } })).toBe("DE");
  expect(communityDiscoverPath(card.slug)).toEqual({ pathname: "/community/[slug]", params: { slug: "futbol-koeln" } });
});

it("uses device languages and distinct reviewed anchors for the Frankfurt options", () => {
  expect(["de-DE", "es-MX", "en-GB", "fr-FR"].map(communityLocale)).toEqual(["de", "es", "en", "en"]);
  const frankfurts = communityCityOptions.filter((option) => option.label.en.startsWith("Frankfurt"));
  expect(frankfurts).toHaveLength(2);
  expect(new Set(frankfurts.map((option) => option.value)).size).toBe(2);
});
