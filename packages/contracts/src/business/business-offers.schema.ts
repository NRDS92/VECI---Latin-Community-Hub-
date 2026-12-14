import { z } from "zod";

export const businessOfferLimits = { sections: 20, items: 200, attachments: 20, promotions: 30, menuBytes: 512 * 1024 } as const;
const id = z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/);
const entityId = z.string().regex(/^[a-f\d]{24}$/i);
const instant = z.iso.datetime();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const title = z.string().trim().min(1).max(100);
const draftTitle = z.string().trim().max(100);
const description = z.string().trim().max(500).optional();
const httpsLink = z.url({ protocol: /^https$/ }).max(2048).refine(raw => {
  const url = new URL(raw);
  return !url.username && !url.password;
}, "URL credentials are forbidden");
const unique = (values: string[]) => new Set(values).size === values.length;

export const ResourceRevisionSchema = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
export const MoneySchema = z.strictObject({
  minorUnits: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  currency: z.literal("EUR"),
});
export const ScopedMenuAssetReferenceSchema = z.strictObject({ assetId: entityId });
export const MenuItemSchema = z.strictObject({
  id, name: title, description, price: MoneySchema,
  availability: z.enum(["available", "unavailable"]),
  image: ScopedMenuAssetReferenceSchema.optional(),
});
const draftItem = MenuItemSchema.extend({ name: draftTitle, price: MoneySchema.optional() });
export const MenuSectionSchema = z.strictObject({ id, name: title, items: z.array(MenuItemSchema).max(businessOfferLimits.items) });
const draftSection = MenuSectionSchema.extend({ name: draftTitle, items: z.array(draftItem).max(businessOfferLimits.items) });
const externalAttachment = z.strictObject({ id, title, kind: z.literal("external"), url: httpsLink });
export const MenuAttachmentSchema = z.discriminatedUnion("kind", [
  externalAttachment,
  z.strictObject({ id, title, kind: z.enum(["pdf", "image"]), assetId: entityId }),
]);
export const BusinessMenuDraftSchema = z.strictObject({
  sections: z.array(draftSection).max(businessOfferLimits.sections),
  attachments: z.array(MenuAttachmentSchema).max(businessOfferLimits.attachments),
}).superRefine(({ sections, attachments }, ctx) => {
  const items = sections.flatMap(section => section.items);
  if (items.length > businessOfferLimits.items) ctx.addIssue({ code: "custom", path: ["sections"], message: "Too many menu items" });
  if (!unique(sections.map(section => section.id)) || !unique(items.map(item => item.id)) ||
      !unique(attachments.map(attachment => attachment.id))) {
    ctx.addIssue({ code: "custom", message: "Duplicate menu identifier" });
  }
});
export const PublishableBusinessMenuSchema = BusinessMenuDraftSchema.safeExtend({
  sections: z.array(MenuSectionSchema).max(businessOfferLimits.sections),
}).refine(menu => menu.attachments.length > 0 || menu.sections.some(section => section.items.length > 0),
  "A published menu must contain a product or attachment");

const publicAsset = z.strictObject({ url: httpsLink });
const publicItem = MenuItemSchema.omit({ image: true }).extend({ image: publicAsset.optional() });
const publicSection = MenuSectionSchema.extend({ items: z.array(publicItem).max(businessOfferLimits.items) });
const publicAttachment = z.discriminatedUnion("kind", [
  externalAttachment, z.strictObject({ id, title, kind: z.enum(["pdf", "image"]), url: httpsLink }),
]);
export const PublicBusinessMenuSchema = z.strictObject({
  businessId: entityId, publishedAt: instant, revision: ResourceRevisionSchema,
  sections: z.array(publicSection).max(businessOfferLimits.sections),
  attachments: z.array(publicAttachment).max(businessOfferLimits.attachments),
});
const lifecycle = {
  businessId: entityId, revision: ResourceRevisionSchema,
  hidden: z.boolean(), removedUntil: instant.optional(), publishedAt: instant.optional(),
};
export const OwnerBusinessMenuSchema = z.strictObject({
  ...lifecycle, state: z.enum(["draft", "published", "withdrawn", "removed"]), draft: BusinessMenuDraftSchema,
});
export const promotionWeekdays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
const scheduleFields = z.strictObject({
  weekdays: z.array(z.enum(promotionWeekdays)).min(1).max(7).refine(unique, "Duplicate weekdays"),
  startLocal: time,
  endLocal: time,
  validFrom: z.iso.date().optional(),
  validThrough: z.iso.date().optional(),
}).refine(({ startLocal, endLocal }) => startLocal !== endLocal, "Equal start and end times")
  .refine(({ validFrom, validThrough }) => !validFrom || !validThrough || validFrom <= validThrough, "Invalid validity interval");
export const PromotionScheduleSchema = scheduleFields.safeExtend({
  timeZone: z.string().max(80).refine(zone => {
    try { new Intl.DateTimeFormat("en", { timeZone: zone }); return /^[A-Za-z_]+(?:\/[A-Za-z_+\d-]+)+$/.test(zone); }
    catch { return false; }
  }, "Invalid IANA timezone"),
});
export const BusinessPromotionDraftSchema = z.strictObject({
  type: z.literal("happy_hour"), title: draftTitle, description, terms: z.string().trim().max(1000).optional(),
  schedule: scheduleFields.optional(),
});
export const PublishableBusinessPromotionSchema = BusinessPromotionDraftSchema.extend({
  title, schedule: PromotionScheduleSchema,
});
export const PromotionAvailabilitySchema = z.strictObject({
  state: z.enum(["active", "upcoming"]), startsAt: instant, endsAt: instant, nextTransitionAt: instant,
});
export const PublicBusinessPromotionSchema = PublishableBusinessPromotionSchema.extend({
  id: entityId, businessId: entityId, publishedAt: instant, revision: ResourceRevisionSchema,
  availability: PromotionAvailabilitySchema,
});
export const OwnerBusinessPromotionSchema = z.strictObject({
  ...lifecycle, id: entityId, state: z.enum(["draft", "published", "paused", "withdrawn", "removed"]),
  draft: BusinessPromotionDraftSchema,
  warnings: z.array(z.literal("OUTSIDE_OPENING_HOURS")).max(1),
});
export const BusinessOfferTransitionSchema = z.enum(["publish", "pause", "resume", "withdraw", "remove", "recover", "hide", "restore"]);
export const BusinessOfferModerationRequestSchema = z.strictObject({ reason: z.string().trim().min(3).max(500) });
export const BusinessOfferReportRequestSchema = BusinessOfferModerationRequestSchema;

const response = <T extends z.ZodType>(data: T) => z.strictObject({ success: z.literal(true), data });
export const PublicBusinessMenuResponseSchema = response(PublicBusinessMenuSchema);
export const OwnerBusinessMenuResponseSchema = response(OwnerBusinessMenuSchema);
export const PublicBusinessPromotionsResponseSchema = response(z.array(PublicBusinessPromotionSchema).max(businessOfferLimits.promotions));
export const OwnerBusinessPromotionResponseSchema = response(OwnerBusinessPromotionSchema);
export const OwnerBusinessPromotionsResponseSchema = response(z.strictObject({
  items: z.array(OwnerBusinessPromotionSchema).max(businessOfferLimits.promotions), nextCursor: entityId.optional(),
}));
export const OwnerBusinessOfferCapabilitiesResponseSchema = response(z.strictObject({
  businessId: entityId,
  draftManagement: z.boolean(),
  publication: z.boolean(),
  assetManagement: z.boolean(),
  safety: z.strictObject({ pause: z.boolean(), withdraw: z.boolean(), delete: z.boolean() }),
  publishedRevision: ResourceRevisionSchema.nullable(),
}));
export const BusinessOfferReportResponseSchema = response(z.strictObject({ id: entityId }));
export type BusinessMenuDraft = z.infer<typeof BusinessMenuDraftSchema>;
export type BusinessPromotionDraft = z.infer<typeof BusinessPromotionDraftSchema>;
export type PromotionSchedule = z.infer<typeof PromotionScheduleSchema>;
export type PromotionAvailability = z.infer<typeof PromotionAvailabilitySchema>;
export type PublishedBusinessPromotion = z.infer<typeof PublishableBusinessPromotionSchema>;
export type BusinessOfferTransition = z.infer<typeof BusinessOfferTransitionSchema>;

export const BusinessOfferAdminModerationResponseSchema = response(z.strictObject({
  id: entityId, businessId: entityId, hidden: z.boolean(), revision: ResourceRevisionSchema,
  state: z.enum(["draft", "published", "paused", "withdrawn", "removed"]),
  history: z.array(z.strictObject({
    action: z.enum(["hide", "restore"]), reason: z.string().max(500), actorId: entityId.optional(),
    at: instant, revision: ResourceRevisionSchema,
  })).max(50),
  reports: z.array(z.strictObject({ id: entityId, reason: z.string().max(500), at: instant })).max(50),
}));
export const ADMIN_PROMOTION_PAGE_SIZE = 20;
export const BusinessOfferAdminPromotionListResponseSchema = response(z.strictObject({
  items: z.array(z.strictObject({
    id: entityId, title: z.string().max(100),
    state: z.enum(["draft", "published", "paused", "withdrawn", "removed"]),
    hidden: z.boolean(), revision: ResourceRevisionSchema, reportCount: z.number().int().nonnegative(),
    createdAt: instant, updatedAt: instant, publishedAt: instant.optional(), removedUntil: instant.optional(),
  })).max(ADMIN_PROMOTION_PAGE_SIZE),
  nextCursor: entityId.optional(),
}));