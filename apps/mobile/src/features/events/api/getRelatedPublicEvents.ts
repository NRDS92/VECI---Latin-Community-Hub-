import { PublicEventSchema } from "@ndrs92/contracts";
import { api } from "../../../api/clients";

export async function getRelatedPublicEvents(id: string, cityId?: string, category?: string, signal?: AbortSignal) {
  const { data } = await api.get("/public/events", {
    params: { cityId, category, excludeEntityId: id, limit: 6 }, signal,
  });
  return PublicEventSchema.array().parse(data.data).filter(event => event.id !== id);
}
