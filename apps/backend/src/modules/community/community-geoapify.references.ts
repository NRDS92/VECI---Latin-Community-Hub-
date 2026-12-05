import type { CommunityFoundationReferenceData } from "./community-foundation.service";

export interface VerifiedCommunityAnchor {
  cityKey: string;
  placeId: string;
  locality: string;
  countryCode: string;
  resultType: "city";
  subdivisionCode?: string;
  latitude?: number;
  longitude?: number;
}

export interface ReviewedCity {
  feature: {
    place_id?: string;
    result_type?: string;
    city?: string;
    country_code?: string;
    state_code?: string;
    lat?: number;
    lon?: number;
  };
  aliases: ReadonlyArray<{ cityId: string; country: string }>;
  equivalentCityFeatures?: ReadonlyArray<Pick<ReviewedCity['feature'], 'place_id' | 'result_type' | 'country_code'>>;
  subdivision?: { countryCode: string; providerStateCode: string; canonicalCode: string };
}

const aliasKey = (cityId: string, country: string) =>
  JSON.stringify([(cityId.startsWith("geoapify:") ? cityId : cityId.trim().normalize("NFC").toLowerCase()), country.trim().normalize("NFC").toLowerCase()]);

// Configure with server-reviewed responses and relationships. Never populate this from a Community request.
export const createCommunityGeographicReferences = (
  reviewedCities: readonly ReviewedCity[],
  supportedCountries: ReadonlySet<string>,
  hasCategory: CommunityFoundationReferenceData["hasCategory"],
): CommunityFoundationReferenceData => {
  const anchors = new Map<string, VerifiedCommunityAnchor | undefined>();
  for (const { feature, aliases, subdivision, equivalentCityFeatures = [] } of reviewedCities) {
    const placeId = feature.place_id?.trim();
    const locality = feature.city?.trim();
    const countryCode = feature.country_code?.trim().toUpperCase();
    if (feature.result_type !== "city" || !placeId || !/^[a-zA-Z0-9_-]{1,110}$/.test(placeId)
      || !locality || !countryCode || !/^[A-Z]{2}$/.test(countryCode) || !supportedCountries.has(countryCode)) continue;

    const anchor: VerifiedCommunityAnchor = {
      cityKey: `geoapify:${placeId}`,
      placeId,
      locality,
      countryCode,
      resultType: "city",
    };
    if (subdivision && subdivision.countryCode === countryCode && feature.state_code?.trim()
      && subdivision.providerStateCode === feature.state_code.trim() && subdivision.canonicalCode.trim()) {
      anchor.subdivisionCode = subdivision.canonicalCode.trim();
    }
    const { lat, lon } = feature;
    if (typeof lat === "number" && typeof lon === "number" && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      anchor.latitude = lat;
      anchor.longitude = lon;
    }
    // Equivalences are reviewed inputs. Names and coordinates never join provider IDs.
    const providerIds = [placeId];
    for (const equivalent of equivalentCityFeatures) {
      const id = equivalent.place_id?.trim();
      if (equivalent.result_type === "city" && equivalent.country_code?.trim().toUpperCase() === countryCode
        && id && /^[a-zA-Z0-9_-]{1,110}$/.test(id)) {
        providerIds.push(id);
      }
    }
    const providerAliases = providerIds.map((id) => ({ cityId: `geoapify:${id}`, country: countryCode }));
    for (const { cityId, country } of [...aliases, ...providerAliases]) {
      const key = aliasKey(cityId, country);
      if (!anchors.has(key)) anchors.set(key, anchor);
      else if (JSON.stringify(anchors.get(key)) !== JSON.stringify(anchor)) anchors.set(key, undefined);
    }
  }

  const cityKeys = new Map<string, string | undefined>();
  for (const [key, anchor] of anchors) {
    const [cityId] = JSON.parse(key) as [string];
    if (!cityId.startsWith("geoapify:")) continue;
    if (!cityKeys.has(cityId)) cityKeys.set(cityId, anchor?.cityKey);
    else if (cityKeys.get(cityId) !== anchor?.cityKey) cityKeys.set(cityId, undefined);
  }

  return {
    canonicalCity: (key) => cityKeys.get(key),
    resolveAnchor: ({ cityId, country }) => {
      const anchor = anchors.get(aliasKey(cityId, country));
      return anchor && { countryCode: anchor.countryCode, subdivisionCode: anchor.subdivisionCode, verifiedAnchor: { ...anchor } };
    },
    hasCountry: (code) => /^[A-Z]{2}$/.test(code) && supportedCountries.has(code),
    hasCategory,
  };
};
