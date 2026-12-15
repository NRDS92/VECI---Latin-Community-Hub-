import { GEOAPIFY_API_KEY } from "../config/env";

export type GeoapifyAddress = {
  formatted?: string; country?: string; city?: string; town?: string; village?: string; municipality?: string; lat?: number; lon?: number;
};

export async function searchGeoapify(text: string, limit = 5, signal?: AbortSignal): Promise<GeoapifyAddress[]> {
  if (!GEOAPIFY_API_KEY) throw new Error("Missing address search configuration");
  const params = new URLSearchParams({ text, apiKey: GEOAPIFY_API_KEY, limit: String(limit) });
  const response = await fetch("https://api.geoapify.com/v1/geocode/search?" + params, { signal });
  if (!response.ok) throw new Error("Address lookup failed");
  const body: { features?: { properties?: GeoapifyAddress }[] } = await response.json();
  if (!Array.isArray(body.features)) throw new Error("Invalid address results");
  return body.features.flatMap(item => item.properties ? [item.properties] : []);
}
