import { z } from "zod";
import {
  CommunityGeographicScopeSchema,
  PublicCommunityFoundationSchema,
} from "./community-foundation.schema.js";
import { CreateCommunityRequestSchema, PublicCommunitySchema } from "./community.schema.js";

export const CommunityDiscoverCategorySchema = z.enum([
  "sports", "culture", "social", "identity", "business",
  "professional", "education", "support", "hobbies", "other",
]);

export const CommunityDiscoverScopeKindSchema = z.enum(
  CommunityGeographicScopeSchema.options.map((scope) => scope.shape.kind.value),
);

export const CommunityDiscoverCursorSchema = z.string().min(1).max(512)
  .regex(/^[A-Za-z0-9._~-]+$/);

const pageLimit = z.number().int().min(1).max(50);
const queryLimit = z.union([
  pageLimit,
  z.string().regex(/^[1-9][0-9]?$/).transform(Number).pipe(pageLimit),
]);

/** Use the same locale-independent fold for a validated query and the public name. */
export const normalizeCommunityDiscoverSearch = (value: string): string =>
  value.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export const CommunityDiscoverQuerySchema = z.strictObject({
  cityId: CreateCommunityRequestSchema.shape.cityId.optional(),
  categoryId: CommunityDiscoverCategorySchema.optional(),
  scopeKind: CommunityDiscoverScopeKindSchema.optional(),
  search: z.string().trim().min(1).max(120)
    .refine((value) => normalizeCommunityDiscoverSearch(value).length > 0).optional(),
  cursor: CommunityDiscoverCursorSchema.optional(),
  limit: queryLimit.default(20),
});

export const PublicCommunityDiscoverCardSchema = z.strictObject({
  type: z.literal("community"),
  ...PublicCommunitySchema.pick({ id: true, slug: true, name: true, cityId: true, country: true }).shape,
  categoryId: CommunityDiscoverCategorySchema.optional(),
  geographicScope: CommunityGeographicScopeSchema.optional(),
  summary: PublicCommunityFoundationSchema.shape.summary,
});

export const CommunityDiscoverPageSchema = z.strictObject({
  items: z.array(PublicCommunityDiscoverCardSchema).max(50),
  nextCursor: CommunityDiscoverCursorSchema.optional(),
});

export const CommunityDiscoverResponseSchema = z.strictObject({
  success: z.literal(true),
  data: CommunityDiscoverPageSchema,
});

export const CommunityDiscoverErrorResponseSchema = z.strictObject({
  success: z.literal(false),
  code: z.enum(["VALIDATION_ERROR", "INVALID_CURSOR", "COMMUNITY_REFERENCE_DATA_UNAVAILABLE", "INTERNAL_ERROR"]),
  message: z.string(),
});

export type CommunityDiscoverCategory = z.infer<typeof CommunityDiscoverCategorySchema>;
export type CommunityDiscoverScopeKind = z.infer<typeof CommunityDiscoverScopeKindSchema>;
export type CommunityDiscoverCursor = z.infer<typeof CommunityDiscoverCursorSchema>;
export type CommunityDiscoverQuery = z.input<typeof CommunityDiscoverQuerySchema>;
export type ParsedCommunityDiscoverQuery = z.output<typeof CommunityDiscoverQuerySchema>;
export type PublicCommunityDiscoverCard = z.infer<typeof PublicCommunityDiscoverCardSchema>;
export type CommunityDiscoverPage = z.infer<typeof CommunityDiscoverPageSchema>;
export type CommunityDiscoverResponse = z.infer<typeof CommunityDiscoverResponseSchema>;
export type CommunityDiscoverErrorResponse = z.infer<typeof CommunityDiscoverErrorResponseSchema>;

// This representation is opt-in so the 0.11.0 card and envelope remain strict.
export const COMMUNITY_DISCOVER_P7_MEDIA_TYPE = "application/vnd.veci.community-discover.p7+json";

export const PublicCommunityDiscoverP7CardSchema = PublicCommunityDiscoverCardSchema
  .omit({ cityId: true, country: true })
  .extend({
    displayLocation: z.strictObject({
      cityId: PublicCommunitySchema.shape.cityId,
      country: PublicCommunitySchema.shape.country,
    }),
    canonicalCityId: z.string().regex(/^geoapify:[A-Za-z0-9_-]{1,110}$/).optional(),
  })
  .refine(({ canonicalCityId, geographicScope }) => canonicalCityId !== undefined || geographicScope === undefined, {
    path: ["geographicScope"],
    message: "Geographic scope requires a canonical anchor",
  });

export const CommunityDiscoverP7PageSchema = CommunityDiscoverPageSchema.extend({
  items: z.array(PublicCommunityDiscoverP7CardSchema).max(50),
});

export const CommunityDiscoverP7ResponseSchema = CommunityDiscoverResponseSchema.extend({
  data: CommunityDiscoverP7PageSchema,
});

export type PublicCommunityDiscoverP7Card = z.infer<typeof PublicCommunityDiscoverP7CardSchema>;
export type CommunityDiscoverP7Page = z.infer<typeof CommunityDiscoverP7PageSchema>;
export type CommunityDiscoverP7Response = z.infer<typeof CommunityDiscoverP7ResponseSchema>;

export const COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE = "application/vnd.veci.community-discover.p7-image+json";

/** Only public profile/cover delivery URLs from the existing upload provider. */
export const PublicCommunityCardImageUrlSchema = z.url().refine(value => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return url.origin === "https://res.cloudinary.com" && !url.username && !url.password
    && !url.search && !url.hash && /^\/[\w-]+\/image\/upload\/(?!s--)[^/]/.test(url.pathname);
});

export const PublicCommunityDiscoverImageCardSchema = PublicCommunityDiscoverP7CardSchema.safeExtend({
  imageUrl: PublicCommunityCardImageUrlSchema.optional(),
});
export const CommunityDiscoverImageResponseSchema = CommunityDiscoverP7ResponseSchema.extend({
  data: CommunityDiscoverP7PageSchema.extend({ items: z.array(PublicCommunityDiscoverImageCardSchema).max(50) }),
});
export type PublicCommunityDiscoverImageCard = z.infer<typeof PublicCommunityDiscoverImageCardSchema>;
