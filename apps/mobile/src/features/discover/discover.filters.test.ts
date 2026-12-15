import { communityCityOptions } from "./communities/communityDiscover.copy";
import { communityDiscoveryFilters, discoveryDate, discoveryFeedType, switchDiscoveryTab } from "./discover.filters";

describe("Discovery filters", () => {
  it("uses the existing backend feed types and a separate Community query", () => {
    expect(["all", "events", "business", "freelancers", undefined]).toEqual([
      discoveryFeedType("all"), discoveryFeedType("events"), discoveryFeedType("businesses"),
      discoveryFeedType("freelancers"), discoveryFeedType("communities"),
    ]);
  });

  it("preserves compatible filters on the same tab and clears contextual filters on a different tab", () => {
    const events = { tab: "events", category: "concert", date: { kind: "today", value: "today" } } as const;
    expect(switchDiscoveryTab(events, "events")).toBe(events);
    expect(switchDiscoveryTab(events, "businesses")).toEqual({ tab: "businesses" });
    expect(discoveryDate(events)).toBe("today");
    expect(discoveryDate({ ...events, tab: "freelancers" })).toBeUndefined();
  });

  it("resolves localized city names to the server's canonical ID and omits unsupported filters", () => {
    expect(communityDiscoveryFilters("Köln", "culture", "  Salsa ")).toEqual({
      cityId: communityCityOptions[0].value, categoryId: "culture", search: "Salsa",
    });
    expect(communityDiscoveryFilters("Munich", "concert", "  ")).toEqual({
      cityId: undefined, categoryId: undefined, search: undefined,
    });
  });
});
