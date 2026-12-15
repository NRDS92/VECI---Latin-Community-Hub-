import { CommunityDiscoverCategorySchema, type PublicCommunityDiscoverImageCard } from "@ndrs92/contracts";
import { communityCityFor } from "./discover.filters";
import type { DiscoverType, DiscoveryListItem, FeedItem } from "./types/discover.types";

export function canIncludeCommunities(tab: DiscoverType, city?: string, category?: string) {
  return tab === "all" && (!city || Boolean(communityCityFor(city)))
    && (!category || CommunityDiscoverCategorySchema.safeParse(category).success);
}

export function mergeDiscoveryCards(
  items: FeedItem[], communities: PublicCommunityDiscoverImageCard[],
): DiscoveryListItem[] {
  if (!communities.length) return items;
  const mixed: DiscoveryListItem[] = [];
  let communityIndex = 0;
  items.forEach((item, index) => {
    mixed.push(item);
    const community = communities[communityIndex];
    if (community && index % 2 === 1) {
      mixed.push(community);
      communityIndex += 1;
    }
  });
  return mixed.concat(communities.slice(communityIndex));
}
