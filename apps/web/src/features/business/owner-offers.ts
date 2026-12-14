import {
    BusinessMenuDraftSchema, BusinessPromotionDraftSchema, OwnerBusinessOfferCapabilitiesResponseSchema,
    OwnerBusinessMenuResponseSchema, OwnerBusinessPromotionResponseSchema,
    OwnerBusinessPromotionsResponseSchema, type BusinessMenuDraft, type BusinessPromotionDraft,
} from "@ndrs92/contracts";
import api from "@/lib/api";

export type OfferResource = { kind: "menu" } | { kind: "promotion"; id?: string };
export type Menu = ReturnType<typeof OwnerBusinessMenuResponseSchema.parse>["data"];
export type Promotion = ReturnType<typeof OwnerBusinessPromotionResponseSchema.parse>["data"];
export type Offer = Menu | Promotion;
export type Transition = "publish" | "withdraw" | "pause" | "resume" | "delete";

const root = (id: string) => "/business/" + encodeURIComponent(id);
function path(id: string, resource: OfferResource) {
    if (resource.kind === "menu") return root(id) + "/menu";
    return root(id) + "/promotions" + (resource.id ? "/" + encodeURIComponent(resource.id) : "");
}

function parse(resource: OfferResource, data: unknown, businessId: string): Offer {
    const offer = (resource.kind === "menu"
        ? OwnerBusinessMenuResponseSchema.parse(data)
        : OwnerBusinessPromotionResponseSchema.parse(data)).data;
    if (offer.businessId !== businessId || (resource.kind === "promotion" && resource.id &&
        (!("id" in offer) || offer.id !== resource.id))) {
        throw new Error("Offer response does not match the selected resource.");
    }
    return offer;
}

export async function readOffer(id: string, resource: OfferResource, signal?: AbortSignal) {
    return parse(resource, (await api.get(path(id, resource), { signal })).data, id);
}

export async function readOfferCapabilities(id: string, resource: OfferResource, signal?: AbortSignal) {
    const response = await api.get(path(id, resource) + "/capabilities", { signal });
    const data = OwnerBusinessOfferCapabilitiesResponseSchema.parse(response.data).data;
    if (data.businessId !== id) throw new Error("Offer capabilities do not match the selected Business.");
    return data;
}

export type OfferCapabilities = Awaited<ReturnType<typeof readOfferCapabilities>>;

export async function listPromotions(id: string, cursor?: string, signal?: AbortSignal) {
    const data = OwnerBusinessPromotionsResponseSchema.parse(
        (await api.get(root(id) + "/promotions", { params: { cursor }, signal })).data
    ).data;
    if (data.items.some(item => item.businessId !== id)) throw new Error("Invalid Business scope.");
    return data;
}

const match = (revision: number) => ({ "If-Match": '"' + revision + '"' });

export async function saveOffer(id: string, resource: OfferResource, draft: BusinessMenuDraft | BusinessPromotionDraft,
    revision: number | undefined, idempotencyKey: string) {
    const url = path(id, resource);
    const options = { headers: revision === undefined ? { "If-None-Match": "*" } : match(revision) };
    const response = resource.kind === "menu"
        ? await api.put(url, BusinessMenuDraftSchema.parse(draft), options)
        : resource.id
            ? await api.put(url, BusinessPromotionDraftSchema.parse(draft), { headers: match(revision!) })
            : await api.post(url, BusinessPromotionDraftSchema.parse(draft), { headers: { "Idempotency-Key": idempotencyKey } });
    return parse(resource, response.data, id);
}

export async function transitionOffer(id: string, resource: OfferResource, revision: number, action: Transition) {
    const url = path(id, resource);
    const options = { headers: match(revision) };
    const response = action === "delete"
        ? await api.delete(url, options)
        : await api.post(url + "/" + action, undefined, options);
    return parse(resource, response.data, id);
}

export function parseEuro(text: string): number | undefined {
    const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(text.trim());
    if (!match) return undefined;
    const value = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
    return Number.isSafeInteger(value) ? value : undefined;
}

export function moveItem<T>(items: T[], index: number, delta: number): T[] {
    const target = index + delta;
    if (index < 0 || index >= items.length || target < 0 || target >= items.length) return items;
    const result = items.slice();
    [result[index], result[target]] = [result[target], result[index]];
    return result;
}

export function eligibleForOffers(business: { category: string; subCategory?: string | null }) {
    return business.category === "food" && ["restaurant", "bar", "cafe"].includes(business.subCategory ?? "");
}
