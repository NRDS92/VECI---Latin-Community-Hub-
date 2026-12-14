import { BusinessPromotionDraftSchema } from "@ndrs92/contracts";
import { describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), post: vi.fn(), delete: vi.fn() }));
vi.mock("@/lib/api", () => ({ default: api }));
import { eligibleForOffers, listPromotions, moveItem, parseEuro, saveOffer, transitionOffer } from "@/features/business/owner-offers";

const businessId = "000000000000000000000001";
const menu = { sections: [], attachments: [] };
const response = { data: { success: true, data: { businessId, revision: 3, state: "draft", hidden: false, draft: menu } } };

describe("owner offer management", () => {
    it("parses exact minor units, including free items and comma decimals", () => {
        expect([parseEuro("0"), parseEuro("12,05"), parseEuro("1.2")]).toEqual([0, 1205, 120]);
        for (const invalid of ["-1", "1.001", "1e2", "9999999999999999999", ""]) expect(parseEuro(invalid)).toBeUndefined();
    });

    it("reorders without mutating and limits actions to eligible food categories", () => {
        const source = ["starter", "main", "dessert"];
        expect(moveItem(source, 1, -1)).toEqual(["main", "starter", "dessert"]);
        expect(moveItem(source, 0, -1)).toBe(source);
        expect(source).toEqual(["starter", "main", "dessert"]);
        expect(eligibleForOffers({ category: "food", subCategory: "cafe" })).toBe(true);
        expect(eligibleForOffers({ category: "retail", subCategory: "cafe" })).toBe(false);
    });

    it("accepts overnight schedules but rejects reversed validity dates", () => {
        const schedule = { weekdays: ["saturday"], startLocal: "23:00", endLocal: "01:00" };
        const draft = { type: "happy_hour", title: "Late night", schedule };
        expect(BusinessPromotionDraftSchema.safeParse(draft).success).toBe(true);
        expect(BusinessPromotionDraftSchema.safeParse({ ...draft, schedule: {
            ...schedule, validFrom: "2026-12-20", validThrough: "2026-12-19",
        } }).success).toBe(false);
    });

    it("sends creation and revision preconditions and surfaces conflicts and disabled controls", async () => {
        api.put.mockResolvedValueOnce(response);
        expect((await saveOffer(businessId, { kind: "menu" }, menu, undefined, "unused")).revision).toBe(3);
        expect(api.put).toHaveBeenLastCalledWith("/business/" + businessId + "/menu", menu, {
            headers: { "If-None-Match": "*" },
        });
        const conflict = { response: { status: 412 } };
        api.put.mockRejectedValueOnce(conflict);
        await expect(saveOffer(businessId, { kind: "menu" }, menu, 2, "unused")).rejects.toBe(conflict);
        expect(api.put).toHaveBeenLastCalledWith("/business/" + businessId + "/menu", menu, { headers: { "If-Match": '"2"' } });
        const disabled = { response: { status: 403, data: { code: "BUSINESS_OFFER_DISABLED" } } };
        api.post.mockRejectedValueOnce(disabled);
        await expect(transitionOffer(businessId, { kind: "menu" }, 3, "publish")).rejects.toBe(disabled);
        expect(api.post).toHaveBeenLastCalledWith("/business/" + businessId + "/menu/publish", undefined, { headers: { "If-Match": '"3"' } });
    });

    it("uses the owner cursor and rejects invalid response shapes", async () => {
        const cursor = "000000000000000000000002";
        api.get.mockResolvedValueOnce({ data: { success: true, data: { items: [], nextCursor: cursor } } });
        expect(await listPromotions(businessId, cursor)).toEqual({ items: [], nextCursor: cursor });
        expect(api.get).toHaveBeenLastCalledWith("/business/" + businessId + "/promotions", { params: { cursor }, signal: undefined });
        api.get.mockResolvedValueOnce({ data: { success: true, data: { items: [], unexpected: true } } });
        await expect(listPromotions(businessId)).rejects.toThrow();
    });
});
