import { PublicBusinessMenuResponseSchema, PublicBusinessPromotionsResponseSchema } from "@ndrs92/contracts";

export type PublicMenu = ReturnType<typeof PublicBusinessMenuResponseSchema.parse>["data"];
export type PublicPromotion = ReturnType<typeof PublicBusinessPromotionsResponseSchema.parse>["data"][number];

async function read(id: string, segment: "menu" | "promotions", signal: AbortSignal): Promise<unknown | null> {
    const base = process.env.NEXT_PUBLIC_API_URL;
    if (!base) throw new Error("Missing public API configuration.");
    const response = await fetch(base.replace(/\/$/, "") + "/public/businesses/" + encodeURIComponent(id) + "/" + segment, {
        signal, credentials: "omit", cache: "no-store",
    });
    if (response.status === 404) return null;
    if (response.status === 403 && (await response.json()).code === "BUSINESS_OFFER_DISABLED") return null;
    if (!response.ok) throw new Error("Could not load public offers.");
    return response.json();
}

export async function readPublicMenu(id: string, signal: AbortSignal) {
    const data = await read(id, "menu", signal);
    if (data === null) return null;
    const menu = PublicBusinessMenuResponseSchema.parse(data).data;
    if (menu.businessId !== id) throw new Error("Business menu scope mismatch.");
    return menu;
}

export async function readPublicPromotions(id: string, signal: AbortSignal) {
    const data = await read(id, "promotions", signal);
    if (data === null) return [];
    const promotions = PublicBusinessPromotionsResponseSchema.parse(data).data;
    if (promotions.some(promotion => promotion.businessId !== id)) throw new Error("Business promotion scope mismatch.");
    return promotions;
}

export function safeMenuLink(value?: string) {
    if (!value) return undefined;
    try {
        const url = new URL(value);
        return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password ? url.href : undefined;
    } catch {
        return undefined;
    }
}
