import {
  COMMUNITY_DISCOVER_P7_MEDIA_TYPE,
  CommunityDiscoverP7ResponseSchema,
  CommunityDiscoverQuerySchema,
  type CommunityDiscoverQuery,
} from "@ndrs92/contracts";

export type CommunityDiscoverFilters = Pick<CommunityDiscoverQuery, "cityId" | "categoryId" | "scopeKind" | "search">;

export class CommunityDiscoverError extends Error {
  constructor(readonly status: number) {
    super("Community Discover request failed");
  }
}

export async function fetchCommunityDiscover(
  filters: CommunityDiscoverFilters,
  cursor: string | undefined,
  signal: AbortSignal,
) {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) throw new Error("Missing Community Discover API URL");
  const query = CommunityDiscoverQuerySchema.parse({ ...filters, cursor, limit: 20 });
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }

  const response = await fetch(`${base.replace(/\/$/, "")}/communities/v2/discover?${params}`, {
    headers: { Accept: COMMUNITY_DISCOVER_P7_MEDIA_TYPE },
    signal,
  });
  if (!response.ok) throw new CommunityDiscoverError(response.status);
  if (response.headers.get("content-type")?.split(";")[0].trim() !== COMMUNITY_DISCOVER_P7_MEDIA_TYPE) {
    throw new Error("Unexpected Community Discover representation");
  }
  return CommunityDiscoverP7ResponseSchema.parse(await response.json()).data;
}
