import { useQuery } from "@tanstack/react-query";
import type { PublicBusiness } from "@ndrs92/contracts";
import { getRelatedPublicBusinesses } from "../api/publicBusiness.api";

export function selectBusinessRecommendations(items: PublicBusiness[], excluded: Iterable<string>, diversify = false) {
  const seen = new Set(excluded);
  const categories = new Set<string>();
  const first: PublicBusiness[] = [];
  const rest: PublicBusiness[] = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    if (diversify && categories.has(item.category)) rest.push(item);
    else { categories.add(item.category); first.push(item); }
  }
  return [...first, ...rest].slice(0, 6);
}

export function useRelatedBusinesses({ id, cityId, category }: PublicBusiness) {
  const city = useQuery({ queryKey: ["business-recommendations", "city", id, cityId], enabled: Boolean(cityId),
    staleTime: 60_000, retry: false, queryFn: ({ signal }) => getRelatedPublicBusinesses({ cityId, excludeEntityId: id }, signal) });
  const similar = useQuery({ queryKey: ["business-recommendations", "similar", id, cityId, category],
    staleTime: 60_000, retry: false, queryFn: async ({ signal }) => {
      const nearby = cityId ? await getRelatedPublicBusinesses({ cityId, category, excludeEntityId: id }, signal) : [];
      if (selectBusinessRecommendations(nearby, [id]).length >= 6) return nearby;
      try { return [...nearby, ...await getRelatedPublicBusinesses({ category, excludeEntityId: id }, signal)]; }
      catch (error) { if (!nearby.length || signal.aborted) throw error; return nearby; }
    } });
  const similarItems = selectBusinessRecommendations(similar.data ?? [], [id]);
  const cityItems = selectBusinessRecommendations(city.data ?? [], [id, ...similarItems.map(item => item.id)], true);
  return { city, similar, cityItems, similarItems };
}
