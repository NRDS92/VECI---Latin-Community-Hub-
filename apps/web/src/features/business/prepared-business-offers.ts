import { BusinessMenuDraftSchema, BusinessPromotionDraftSchema, type BusinessMenuDraft, type BusinessPromotionDraft } from "@ndrs92/contracts";
import { isAxiosError } from "axios";
import { readOffer, readOfferCapabilities, saveOffer } from "./owner-offers";

type DraftState = "pending" | "saved" | "disabled" | "invalid" | "error" | "conflict" | "uncertain";
type Prepared<T> = { draft: T; state: DraftState; locked?: boolean };
export type PreparedPromotion = Prepared<BusinessPromotionDraft> & { key: string };
export type PreparedOffers = {
    businessId?: string;
    registrationUnconfirmed?: boolean;
    menu?: Prepared<BusinessMenuDraft>;
    promotions: PreparedPromotion[];
};

export type PreparedTarget = { kind: "menu" } | { kind: "promotion"; key: string };

export function hasPreparedOffers(offers: PreparedOffers) {
    return Boolean(offers.menu || offers.promotions.length);
}

export function hasPendingOffers(offers: PreparedOffers) {
    return Boolean((offers.menu && offers.menu.state !== "saved") ||
        offers.promotions.some(promotion => promotion.state !== "saved"));
}

export async function persistPreparedOffer(
    businessId: string,
    target: PreparedTarget,
    entry: Prepared<BusinessMenuDraft | BusinessPromotionDraft>,
    onAttempt: () => void,
): Promise<{ state: DraftState; locked?: boolean }> {
    const resource = target.kind === "menu" ? { kind: "menu" as const } : { kind: "promotion" as const };
    const parsed = (target.kind === "menu" ? BusinessMenuDraftSchema : BusinessPromotionDraftSchema).safeParse(entry.draft);
    if (!parsed.success) return { state: "invalid" };
    try {
        const capability = await readOfferCapabilities(businessId, resource);
        if (!capability.draftManagement) return { state: "disabled", locked: entry.locked };
    } catch {
        return { state: "error", locked: entry.locked };
    }
    try {
        onAttempt();
        await saveOffer(businessId, resource, parsed.data, undefined, target.kind === "promotion" ? target.key : "");
        return { state: "saved" };
    } catch (error) {
        const status = isAxiosError(error) ? error.response?.status : undefined;
        if (target.kind === "menu" && status === 412) {
            try {
                const existing = await readOffer(businessId, resource);
                if (existing.state !== "removed" && JSON.stringify(existing.draft) === JSON.stringify(parsed.data)) {
                    return { state: "saved" };
                }
                return { state: "conflict" };
            } catch {
                return { state: "uncertain", locked: true };
            }
        }
        if (status === 403 || status === 401) return { state: "disabled", locked: entry.locked };
        if (status === 400 || status === 422) return { state: "invalid", locked: entry.locked };
        if (status === 409) return { state: "conflict", locked: entry.locked };
        return { state: "uncertain", locked: true };
    }
}
