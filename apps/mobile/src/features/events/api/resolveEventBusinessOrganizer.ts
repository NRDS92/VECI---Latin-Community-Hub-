import { PublicBusinessSchema } from "@ndrs92/contracts";
import { api } from "../../../api/clients";
import { getPublicBusinessBySlug } from "../../business/api/publicBusiness.api";

export async function resolveEventBusinessOrganizer(id: string, slug: string, cityId?: string) {
  const resolved = await getPublicBusinessBySlug(slug).catch(() => undefined);
  if (resolved?.id === id) return resolved.slug;

  const { data } = await api.get("/public/businesses", { params: { cityId, limit: 20 } });
  const candidate = PublicBusinessSchema.array().parse(data.data).find(business => business.id === id);
  if (!candidate || candidate.slug === slug) return undefined;
  const verified = await getPublicBusinessBySlug(candidate.slug);
  return verified.id === id ? verified.slug : undefined;
}
