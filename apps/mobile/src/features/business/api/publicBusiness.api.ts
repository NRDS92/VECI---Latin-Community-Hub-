import axios from "axios";
import { PublicBusinessSchema, type PublicBusiness } from "@ndrs92/contracts";
import { API_V1_URL } from "../../../config/env";

export async function getRelatedPublicBusinesses(filters: {
  cityId?: string; category?: string; excludeEntityId: string;
}, signal?: AbortSignal) {
  const { data } = await publicApi.get<{ success?: unknown; data?: unknown }>("/public/businesses", {
    params: { ...filters, limit: 20 }, signal,
  });
  if (data.success !== true) throw new Error("Unable to load public Business recommendations");
  return PublicBusinessSchema.array().parse(data.data);
}

const publicApi = axios.create({ baseURL: API_V1_URL, timeout: 15000 });

export async function getPublicBusinessBySlug(slug: string): Promise<PublicBusiness> {
  const { data } = await publicApi.get<{
    success?: unknown;
    data?: { publication?: { entityType?: unknown }; entity?: unknown };
  }>(`/public/content/${encodeURIComponent(slug)}`);

  if (data?.success !== true || data.data?.publication?.entityType !== "BUSINESS") {
    throw new Error("Expected a public business publication");
  }

  return PublicBusinessSchema.parse(data.data.entity);
}
