import { CommunityGeographicScopeSchema, normalizeCommunityDiscoverSearch, type CommunityGeographicScope } from "@ndrs92/contracts";
import { communityFoundationReferences } from "./community-foundation.references";
import type { CommunityFoundationReferenceData } from "./community-foundation.service";
import type { ICommunity } from "./community.models";

// Bump when normalization, scope validation or the reviewed geographic mappings change.
export const DISCOVER_METADATA_VERSION = 1;
export const DISCOVER_PREFIX_INDEX = "community_discover_prefix";
export const DISCOVER_CITY_INDEX = "community_discover_city";

export interface CommunityDiscoverMetadata {
  version: number;
  name: string;
  cityKey?: string;
  scopeKind?: CommunityGeographicScope["kind"];
}

type Anchor = Pick<ICommunity, "cityId" | "country">;

export const matchesCommunityGeography = (
  scope: CommunityGeographicScope, anchor: Anchor, references?: CommunityFoundationReferenceData,
) => {
  const resolved = references?.resolveAnchor({ cityId: anchor.cityId, country: anchor.country });
  if (!references || !resolved) return false;
  if (scope.kind === "international") {
    return scope.countryCodes.includes(resolved.countryCode) && scope.countryCodes.every((code) => references.hasCountry(code));
  }
  return scope.countryCode === resolved.countryCode && references.hasCountry(scope.countryCode)
    && (scope.kind !== "regional" || scope.subdivisionCode === resolved.subdivisionCode);
};

export const buildCommunityDiscoverMetadata = (
  source: Pick<ICommunity, "name" | "cityId" | "country" | "geographicScope">,
): CommunityDiscoverMetadata => {
  const references = communityFoundationReferences;
  const cityKey = references.resolveAnchor(source)?.verifiedAnchor?.cityKey;
  const scope = CommunityGeographicScopeSchema.safeParse(source.geographicScope);
  return {
    version: DISCOVER_METADATA_VERSION,
    name: normalizeCommunityDiscoverSearch(source.name),
    ...(cityKey ? { cityKey } : {}),
    ...(scope.success && matchesCommunityGeography(scope.data, source, references) ? { scopeKind: scope.data.kind } : {}),
  };
};
