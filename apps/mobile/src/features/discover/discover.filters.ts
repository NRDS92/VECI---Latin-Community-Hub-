import { CommunityDiscoverCategorySchema, normalizeCommunityDiscoverSearch } from "@ndrs92/contracts";
import { communityCityOptions } from "./communities/communityDiscover.copy";
import type { DiscoverType } from "./types/discover.types";

export type DateFilter = { kind: "today" | "weekend" | "custom"; value: string };
export type DiscoveryFilters = { tab: DiscoverType; category?: string; date?: DateFilter };

export function switchDiscoveryTab(filters: DiscoveryFilters, tab: DiscoverType): DiscoveryFilters {
  return filters.tab === tab ? filters : { tab };
}

export function discoveryFeedType(tab: DiscoverType) {
  switch (tab) {
    case "all": return "all";
    case "events": return "events";
    case "businesses": return "business";
    case "freelancers": return "freelancers";
    case "communities": return undefined;
  }
}

export function discoveryDate(filters: DiscoveryFilters) {
  return filters.tab === "events" ? filters.date?.value : undefined;
}

export function communityCityFor(name?: string) {
  const key = name?.trim().toLowerCase();
  return communityCityOptions.find(({ label }) =>
    Object.values(label).some(value => value.toLowerCase() === key)
  );
}

export function communityDiscoveryFilters(city?: string, category?: string, search = "") {
  const parsedCategory = CommunityDiscoverCategorySchema.safeParse(category);
  return {
    cityId: communityCityFor(city)?.value,
    categoryId: parsedCategory.success ? parsedCategory.data : undefined,
    search: normalizeCommunityDiscoverSearch(search) ? search.trim() : undefined,
  };
}
