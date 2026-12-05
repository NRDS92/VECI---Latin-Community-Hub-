import { communityFoundationReferences } from "./community-foundation.references";
import { createCommunityGeographicReferences } from "./community-geoapify.references";

const feature = { result_type: "city", place_id: "fixture-city", city: "Shared Name", country_code: "de", state_code: "ST", lat: 50, lon: 12 };
const alias = { cityId: "Shared Name", country: "Germany" };
const subdivision = { countryCode: "DE", providerStateCode: "ST", canonicalCode: "fixture-subdivision" };
const build = (cities: Parameters<typeof createCommunityGeographicReferences>[0]) =>
  createCommunityGeographicReferences(cities, new Set(["DE", "FR"]), () => false);

it("uses the same verified city anchor for an explicit alias and the provider key", () => {
  const references = build([{ feature, subdivision, aliases: [alias] }]);
  const resolved = references.resolveAnchor(alias);
  expect(resolved).toEqual({ countryCode: "DE", subdivisionCode: "fixture-subdivision", verifiedAnchor: {
    cityKey: "geoapify:fixture-city", placeId: "fixture-city", locality: "Shared Name", countryCode: "DE",
    resultType: "city", subdivisionCode: "fixture-subdivision", latitude: 50, longitude: 12,
  } });
  expect(references.resolveAnchor({ cityId: "geoapify:fixture-city", country: "DE" })).toEqual(resolved);
  expect(references.hasCountry("FR")).toBe(true);
  expect(references.hasCountry("XX")).toBe(false);
  expect(references.resolveAnchor({ ...alias, country: "France" })).toBeUndefined();
});

it("leaves ambiguous aliases unresolved while preserving distinct city identities", () => {
  const references = build([
    { feature, aliases: [alias] },
    { feature: { ...feature, place_id: "fixture-other" }, aliases: [alias] },
  ]);
  expect(references.resolveAnchor(alias)).toBeUndefined();
  expect(references.resolveAnchor({ cityId: "geoapify:fixture-other", country: "DE" })?.verifiedAnchor?.placeId).toBe("fixture-other");
});

it("ignores address-level, unknown-country and incomplete references", () => {
  for (const invalid of [{ ...feature, result_type: "building" }, { ...feature, country_code: "XX" },
    { ...feature, country_code: undefined }, { ...feature, place_id: undefined }]) {
    expect(build([{ feature: invalid, aliases: [alias] }]).resolveAnchor(alias)).toBeUndefined();
  }
});

it("omits unverified subdivision relationships and invalid coordinates", () => {
  const references = build([{ feature: { ...feature, lat: 100 }, aliases: [alias],
    subdivision: { ...subdivision, countryCode: "FR" } }]);
  const anchor = references.resolveAnchor(alias)?.verifiedAnchor;
  expect(anchor).toBeDefined();
  expect(anchor?.subdivisionCode).toBeUndefined();
  expect(anchor?.latitude).toBeUndefined();
  const missing = build([{ feature: { ...feature, state_code: undefined }, aliases: [alias], subdivision }]);
  expect(missing.resolveAnchor(alias)?.subdivisionCode).toBeUndefined();
});

const resolve = (cityId: string, country = "DE") => communityFoundationReferences.resolveAnchor({ cityId, country });

it("maps both reviewed Bonn references to the forward-search anchor", () => {
  const authoritative = "geoapify:5181221631ec681c405980be88111d5e4940f00101f9012cf4000000000000c00208920304426f6e6e";
  const autocomplete = "geoapify:5181221631ec681c405980be88111d5e4940f00103f901316c920100000000c00208920304426f6e6e";
  expect(resolve(authoritative)?.verifiedAnchor?.cityKey).toBe(authoritative);
  expect(resolve(autocomplete)).toEqual(resolve(authoritative));
  expect(resolve("Bonn")?.subdivisionCode).toBe("DE-NW");
});

it("keeps the two Frankfurt anchors separate and leaves the shared alias unresolved", () => {
  const main = resolve("Frankfurt am Main");
  const oder = resolve("Frankfurt (Oder)");
  expect(main?.subdivisionCode).toBe("DE-HE");
  expect(oder?.subdivisionCode).toBe("DE-BB");
  expect(main?.verifiedAnchor?.cityKey).not.toBe(oder?.verifiedAnchor?.cityKey);
  expect(resolve("Frankfurt")).toBeUndefined();
});

it.each([
  ["Köln", "DE", "DE-NW"], ["Düsseldorf", "DE", "DE-NW"], ["Berlin", "DE", "DE-BE"],
  ["Hamburg", "DE", "DE-HH"], ["Madrid", "ES", "ES-MD"], ["Barcelona", "ES", "ES-CT"],
])("resolves reviewed subdivision for %s", (city, country, code) => {
  expect(resolve(city, country)?.subdivisionCode).toBe(code);
  expect(resolve(city, "XX")).toBeUndefined();
});

it("rejects amenity equivalents and leaves unknown subdivisions unresolved", () => {
  const references = build([{ feature: { ...feature, state_code: "XX" }, subdivision, aliases: [alias],
    equivalentCityFeatures: [{ place_id: "fixture-amenity", result_type: "amenity", country_code: "de" }],
  }]);
  expect(references.resolveAnchor({ cityId: "geoapify:fixture-amenity", country: "DE" })).toBeUndefined();
  expect(references.resolveAnchor(alias)?.subdivisionCode).toBeUndefined();
});
