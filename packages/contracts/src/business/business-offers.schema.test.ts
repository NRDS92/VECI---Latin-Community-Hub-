import { describe, expect, it } from "vitest";
import {
  BusinessMenuDraftSchema, MoneySchema, PromotionScheduleSchema, PublicBusinessMenuSchema, PublishableBusinessMenuSchema,
} from "./business-offers.schema.js";

const oid = "507f1f77bcf86cd799439011";
const item = { id: "coffee", name: "Coffee", price: { minorUnits: 0, currency: "EUR" }, availability: "available" };
const external = { id: "site", title: "Website", kind: "external", url: "https://example.com/menu" };

describe("additive Business offers contracts", () => {
  it("accepts a hybrid menu with zero-price items and all attachment formats", () => {
    expect(PublishableBusinessMenuSchema.parse({
      sections: [{ id: "drinks", name: "Drinks", items: [{ ...item, image: { assetId: oid } }] }],
      attachments: [external, { id: "pdf", title: "PDF", kind: "pdf", assetId: oid },
        { id: "image", title: "Image", kind: "image", assetId: oid }],
    }).sections[0].items[0].price.minorUnits).toBe(0);
  });

  it.each([-1, 0.1, Number.MAX_SAFE_INTEGER + 1])("rejects invalid minor units %s", minorUnits => {
    expect(MoneySchema.safeParse({ minorUnits, currency: "EUR" }).success).toBe(false);
  });

  it("rejects unsupported currency and unknown fields", () => {
    expect(MoneySchema.safeParse({ minorUnits: 0, currency: "USD" }).success).toBe(false);
    expect(MoneySchema.safeParse({ minorUnits: 0, currency: "EUR", tax: 0 }).success).toBe(false);
  });

  it.each(["http://example.com/menu", "https://a:b@example.com/menu", "javascript:alert(1)"])("rejects unsafe URL %s", url => {
    expect(BusinessMenuDraftSchema.safeParse({ sections: [], attachments: [{ ...external, url }] }).success).toBe(false);
  });

  it("rejects duplicate IDs, excess total items, sections, and attachments", () => {
    const section = (count: number, prefix: string) => ({
      id: prefix, name: prefix, items: Array.from({ length: count }, (_, n) => ({ ...item, id: prefix + n })),
    });
    for (const value of [
      { sections: [section(101, "a"), section(100, "b")], attachments: [] },
      { sections: [section(1, "a"), section(1, "a")], attachments: [] },
      { sections: Array.from({ length: 21 }, (_, n) => section(0, "section" + n)), attachments: [] },
      { sections: [], attachments: Array.from({ length: 21 }, (_, n) => ({ ...external, id: "attachment" + n })) },
    ]) expect(BusinessMenuDraftSchema.safeParse(value).success).toBe(false);
  });

  it("accepts incomplete drafts but rejects their publication", () => {
    const incomplete = { sections: [{ id: "s", name: "", items: [{ id: "i", name: "", availability: "available" }] }], attachments: [] };
    expect(BusinessMenuDraftSchema.safeParse(incomplete).success).toBe(true);
    expect(PublishableBusinessMenuSchema.safeParse(incomplete).success).toBe(false);
  });

  it("rejects storage references and drafts in a public DTO", () => {
    const base = { businessId: oid, publishedAt: "2026-01-01T10:00:00Z", revision: 1, sections: [] };
    expect(PublicBusinessMenuSchema.safeParse({ ...base, attachments: [external] }).success).toBe(true);
    expect(PublicBusinessMenuSchema.safeParse({ ...base, draft: {}, attachments: [external] }).success).toBe(false);
    expect(PublicBusinessMenuSchema.safeParse({ ...base, attachments: [{ id: "pdf", title: "PDF", kind: "pdf", assetId: oid }] }).success).toBe(false);
  });

  it("validates weekdays, DST zone names, and ordered local dates", () => {
    const schedule = { weekdays: ["sunday"], startLocal: "23:00", endLocal: "02:00", timeZone: "Europe/Berlin" };
    expect(PromotionScheduleSchema.safeParse(schedule).success).toBe(true);
    expect(PromotionScheduleSchema.safeParse({ ...schedule, weekdays: ["sunday", "sunday"] }).success).toBe(false);
    expect(PromotionScheduleSchema.safeParse({ ...schedule, timeZone: "+01:00" }).success).toBe(false);
    expect(PromotionScheduleSchema.safeParse({ ...schedule, validFrom: "2026-04-04", validThrough: "2026-04-03" }).success).toBe(false);
  });
});
