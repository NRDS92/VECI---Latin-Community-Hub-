import { createCommunityGeographicReferences, type ReviewedCity } from "./community-geoapify.references";

// Reviewed city-level forward-search references, 2026-12-03. Geoapify / © OpenStreetMap contributors (ODbL).
// Bonn equivalence is supported by shared Wikidata Q586 in both Details responses and municipal key 05314000.
// Subdivisions were checked against the German National Library DIN ISO list and European Commission tables.
// Provider IDs may change. Review evidence before extending or replacing a reference.
const reviewedCity = (
  placeId: string, locality: string, countryCode: string, country: string,
  stateCode: string, subdivisionCode: string, latitude: number, longitude: number,
  names: readonly string[], equivalentId: string | null,
): ReviewedCity => ({
  feature: { place_id: placeId, city: locality, result_type: "city", country_code: countryCode,
    state_code: stateCode, lat: latitude, lon: longitude },
  aliases: names.flatMap((cityId) => [{ cityId, country }, { cityId, country: countryCode }]),
  subdivision: { countryCode, providerStateCode: stateCode, canonicalCode: subdivisionCode },
  equivalentCityFeatures: equivalentId ? [{ place_id: equivalentId, result_type: "city", country_code: countryCode }] : [],
});

const reviewedCities = [
  reviewedCity("518d0a9c6c03d71b4059c26b97361c784940f00101f90172f4000000000000c00208920307436f6c6f676e65", "Cologne", "DE", "Germany",
    "NW", "DE-NW", 50.938361, 6.959974, ["Köln","Cologne"], null),
  reviewedCity("513dbf83faf11a1b4059d2ba57f7d99c4940f00101f9014bf4000000000000c0020892030a44757373656c646f7266", "Dusseldorf", "DE", "Germany",
    "NW", "DE-NW", 51.2254018, 6.7763137, ["Düsseldorf","Dusseldorf"], null),
  reviewedCity("5181221631ec681c405980be88111d5e4940f00101f9012cf4000000000000c00208920304426f6e6e", "Bonn", "DE", "Germany",
    "NW", "DE-NW", 50.7352621, 7.1024635, ["Bonn"], "5181221631ec681c405980be88111d5e4940f00103f901316c920100000000c00208920304426f6e6e"),
  reviewedCity("513147ea984eca2a4059cb694fc939424a40f00101f901d6f3000000000000c002089203064265726c696e", "Berlin", "DE", "Germany",
    "BE", "DE-BE", 52.5173885, 13.3951309, ["Berlin"], null),
  reviewedCity("51efe3688eac00244059f855140a6cc64a40f00101f9013ef5000000000000c0020892030748616d62757267", "Hamburg", "DE", "Germany",
    "HH", "DE-HH", 53.5501721, 10.0013165, ["Hamburg"], null),
  reviewedCity("517c0e2c47c8a00dc059dec7d11c59354440f00101f901c047510000000000c002089203064d6164726964", "Madrid", "ES", "Spain",
    "MD", "ES-MD", 40.416782, -3.703507, ["Madrid"], null),
  reviewedCity("517009c03fa56a0140596f8c5363f8b04440f00101f9012e4f050000000000c0020892030942617263656c6f6e61", "Barcelona", "ES", "Spain",
    "CT", "ES-CT", 41.3825802, 2.177073, ["Barcelona"], null),
  reviewedCity("5100bf901f3b5d21405926be7f98290e4940f00101f901c0f3000000000000c002089203094672616e6b66757274", "Frankfurt", "DE", "Germany",
    "HE", "DE-HE", 50.1106444, 8.6820917, ["Frankfurt","Frankfurt am Main"], null),
  reviewedCity("518f71c5c551192d40594e000f56ad2b4a40f00101f9013bf4000000000000c002089203104672616e6b6675727420284f64657229", "Frankfurt (Oder)", "DE", "Germany",
    "BB", "DE-BB", 52.3412273, 14.549452, ["Frankfurt","Frankfurt (Oder)"], null),
];

const categoryIds = new Set(["sports", "culture", "social", "identity", "business",
  "professional", "education", "support", "hobbies", "other"]);

export const communityFoundationReferences = createCommunityGeographicReferences(
  reviewedCities, new Set(["DE", "ES"]), (categoryId) => categoryIds.has(categoryId),
);
