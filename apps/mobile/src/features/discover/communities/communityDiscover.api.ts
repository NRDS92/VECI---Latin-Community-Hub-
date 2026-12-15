import axios, { isAxiosError } from "axios";
import {
  COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE,
  CommunityDiscoverImageResponseSchema,
  type ParsedCommunityDiscoverQuery,
} from "@ndrs92/contracts";
import { API_V1_URL } from "../../../config/env";

export type CommunityFilters = Pick<ParsedCommunityDiscoverQuery, "cityId" | "categoryId" | "scopeKind" | "search">;

const publicApi = axios.create({ baseURL: API_V1_URL, timeout: 15000 });

class CommunityRepresentationUnavailable extends Error {}

export function communityDiscoverError(error: unknown) {
  if (error instanceof CommunityRepresentationUnavailable) return "unavailable";
  const status = isAxiosError(error) ? error.response?.status : undefined;
  if (status === 503) return "reconciling";
  if (status === 404 || status === 405 || status === 406 || status === 501) return "unavailable";
  return "failed";
}

export async function fetchCommunityDiscover(filters: CommunityFilters, cursor?: string, signal?: AbortSignal) {
  const { data, headers } = await publicApi.get<unknown>("/communities/v2/discover", {
    headers: { Accept: COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE },
    params: { ...filters, cursor },
    signal,
  });
  const mediaType = headers["content-type"];
  if (typeof mediaType !== "string" || mediaType.split(";")[0].trim().toLowerCase() !== COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE) {
    throw new CommunityRepresentationUnavailable("The server did not negotiate Community Discovery with images");
  }
  return CommunityDiscoverImageResponseSchema.parse(data).data;
}
