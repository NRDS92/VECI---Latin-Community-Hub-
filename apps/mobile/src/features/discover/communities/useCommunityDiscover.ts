import { infiniteQueryOptions, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { normalizeCommunityDiscoverSearch, type PublicCommunityDiscoverImageCard } from "@ndrs92/contracts";
import { communityDiscoverError, fetchCommunityDiscover, type CommunityFilters } from "./communityDiscover.api";

export function communityDiscoverKey(filters: CommunityFilters) {
  return [
    "communityDiscoverImages",
    filters.cityId ?? "",
    filters.categoryId ?? "",
    filters.scopeKind ?? "",
    normalizeCommunityDiscoverSearch(filters.search ?? ""),
  ] as const;
}

export const communityDiscoverPath = (slug: string) => ({
  pathname: "/community/[slug]" as const,
  params: { slug },
});

export function communityDisplayLocation({ canonicalCityId, displayLocation }: PublicCommunityDiscoverImageCard) {
  if (!canonicalCityId) return undefined;
  return displayLocation.cityId.startsWith("geoapify:")
    ? displayLocation.country
    : `${displayLocation.cityId}, ${displayLocation.country}`;
}

export function uniqueCommunityCards(pages: { items: PublicCommunityDiscoverImageCard[] }[]) {
  const seen = new Set<string>();
  return pages.flatMap(({ items }) => items.filter(({ id }) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  }));
}

export function communityDiscoverOptions(filters: CommunityFilters) {
  return infiniteQueryOptions({
    queryKey: communityDiscoverKey(filters),
    queryFn: ({ pageParam, signal }) => fetchCommunityDiscover(filters, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page, _pages, _last, cursors) =>
      page.nextCursor && !cursors.includes(page.nextCursor) ? page.nextCursor : undefined,
    staleTime: 30_000,
    retry: (count, error) => count === 0 && communityDiscoverError(error) === "failed",
  });
}

export function useCommunityDiscover(filters: CommunityFilters = {}, enabled = true) {
  const queryClient = useQueryClient();
  const options = communityDiscoverOptions(filters);
  const query = useInfiniteQuery({ ...options, enabled });
  return {
    ...query,
    items: uniqueCommunityCards(query.data?.pages ?? []),
    refreshFromStart: () => queryClient.resetQueries({ queryKey: options.queryKey, exact: true }),
  };
}
