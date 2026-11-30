import { z } from "zod";

export const FreelancerCategorySchema = z.enum([
  "home_services",
  "repair",
  "design_creative",
  "beauty_wellness",
  "photography",
  "education_tutoring",
  "translation",
  "gardening",
  "crafts_products",
  "pet_care",
  "childcare",
  "consulting",
  "other",
]);

export const FreelancerServiceModeSchema = z.enum([
  "online",
  "at_home",
  "mobile",
  "on_site",
]);

export const FreelancerModerationStatusSchema = z.enum(["pending", "approved", "rejected"]);
export const FreelancerStatusSchema = z.enum(["active", "blocked"]);

const SafeWebUrlSchema = z.url().refine((value) => /^https?:\/\//i.test(value), "URL must use HTTP or HTTPS");

export const FreelancerImagesSchema = z.object({
  profile: SafeWebUrlSchema,
  cover: SafeWebUrlSchema.optional(),
  gallery: z.array(SafeWebUrlSchema).max(20).default([]),
}).strict();

export const FreelancerContactSchema = z.object({
  whatsapp: z.string().trim().min(3).max(40).optional(),
  instagram: z.string().trim().min(1).max(100).optional(),
  email: z.email().optional(),
  website: SafeWebUrlSchema.optional(),
}).strict();

const FixedPricingSchema = z.object({
  type: z.literal("fixed"), currency: z.literal("EUR"), amount: z.number().nonnegative(), description: z.string().trim().max(500).optional(),
}).strict();
const HourlyPricingSchema = z.object({
  type: z.literal("hourly"), currency: z.literal("EUR"), amount: z.number().nonnegative(), description: z.string().trim().max(500).optional(),
}).strict();
const StartingAtPricingSchema = z.object({
  type: z.literal("starting_at"), currency: z.literal("EUR"), amount: z.number().nonnegative(), description: z.string().trim().max(500).optional(),
}).strict();
const RangePricingSchema = z.object({
  type: z.literal("range"), currency: z.literal("EUR"), minAmount: z.number().nonnegative(), maxAmount: z.number().nonnegative(), description: z.string().trim().max(500).optional(),
}).strict().refine((value) => value.maxAmount >= value.minAmount, "Maximum price must be greater than or equal to minimum price");
const OnRequestPricingSchema = z.object({
  type: z.literal("on_request"), description: z.string().trim().max(500).optional(),
}).strict();
export const FreelancerPricingSchema = z.discriminatedUnion("type", [
  FixedPricingSchema, HourlyPricingSchema, StartingAtPricingSchema, RangePricingSchema, OnRequestPricingSchema,
]);

const NonEmptyStringsSchema = (maxItems: number, maxLength: number) =>
  z.array(z.string().trim().min(1).max(maxLength)).max(maxItems);

export const CreateFreelancerRequestSchema = z.object({
  displayName: z.string().trim().min(2).max(120),
  headline: z.string().trim().min(3).max(160),
  description: z.string().trim().min(1).max(5000),
  category: FreelancerCategorySchema,
  specialties: NonEmptyStringsSchema(20, 80).default([]),
  services: NonEmptyStringsSchema(30, 120).min(1),
  languages: NonEmptyStringsSchema(20, 40).default([]),
  cityId: z.string().trim().min(1).max(120),
  country: z.string().trim().min(2).max(120),
  serviceArea: NonEmptyStringsSchema(20, 120).default([]),
  serviceModes: z.array(FreelancerServiceModeSchema).min(1).max(4),
  images: FreelancerImagesSchema,
  pricing: FreelancerPricingSchema.optional(),
  contact: FreelancerContactSchema.optional(),
}).strict();

export const UpdateFreelancerRequestSchema = z.object({
  displayName: CreateFreelancerRequestSchema.shape.displayName.optional(),
  headline: CreateFreelancerRequestSchema.shape.headline.optional(),
  description: CreateFreelancerRequestSchema.shape.description.optional(),
  category: FreelancerCategorySchema.optional(),
  specialties: NonEmptyStringsSchema(20, 80).optional(),
  services: NonEmptyStringsSchema(30, 120).min(1).optional(),
  languages: NonEmptyStringsSchema(20, 40).optional(),
  cityId: CreateFreelancerRequestSchema.shape.cityId.optional(),
  country: CreateFreelancerRequestSchema.shape.country.optional(),
  serviceArea: NonEmptyStringsSchema(20, 120).optional(),
  serviceModes: z.array(FreelancerServiceModeSchema).min(1).max(4).optional(),
  images: z.object({
    profile: SafeWebUrlSchema.optional(),
    cover: SafeWebUrlSchema.nullable().optional(),
    gallery: z.array(SafeWebUrlSchema).max(20).optional(),
  }).strict().optional(),
  pricing: FreelancerPricingSchema.nullable().optional(),
  contact: z.object({
    whatsapp: FreelancerContactSchema.shape.whatsapp.nullable().optional(),
    instagram: FreelancerContactSchema.shape.instagram.nullable().optional(),
    email: FreelancerContactSchema.shape.email.nullable().optional(),
    website: FreelancerContactSchema.shape.website.nullable().optional(),
  }).strict().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field must be updated");

export const PublicFreelancerSchema = z.object({
  id: z.string(),
  slug: z.string(),
  displayName: z.string(),
  headline: z.string(),
  description: z.string(),
  category: FreelancerCategorySchema,
  specialties: z.array(z.string()),
  services: z.array(z.string()),
  languages: z.array(z.string()),
  cityId: z.string(),
  country: z.string(),
  serviceArea: z.array(z.string()),
  serviceModes: z.array(FreelancerServiceModeSchema),
  images: FreelancerImagesSchema,
  pricing: FreelancerPricingSchema.optional(),
  contact: FreelancerContactSchema,
  createdAt: z.iso.datetime(),
}).strict();

export const OwnerFreelancerSchema = PublicFreelancerSchema.extend({
  ownerId: z.string(),
  moderationStatus: FreelancerModerationStatusSchema,
  moderationReason: z.string().optional(),
  status: FreelancerStatusSchema,
  updatedAt: z.iso.datetime(),
}).strict();

export const PublicFreelancerResponseSchema = z.object({ success: z.literal(true), data: PublicFreelancerSchema }).strict();
export const PublicFreelancersResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ items: z.array(PublicFreelancerSchema), page: z.number().int().positive(), hasMore: z.boolean() }).strict(),
}).strict();
export const OwnerFreelancerResponseSchema = z.object({ success: z.literal(true), data: OwnerFreelancerSchema }).strict();
export const OwnerFreelancersResponseSchema = z.object({ success: z.literal(true), data: z.array(OwnerFreelancerSchema) }).strict();

export type FreelancerCategory = z.infer<typeof FreelancerCategorySchema>;
export type FreelancerServiceMode = z.infer<typeof FreelancerServiceModeSchema>;
export type FreelancerModerationStatus = z.infer<typeof FreelancerModerationStatusSchema>;
export type FreelancerStatus = z.infer<typeof FreelancerStatusSchema>;
export type FreelancerPricing = z.infer<typeof FreelancerPricingSchema>;
export type FreelancerImages = z.infer<typeof FreelancerImagesSchema>;
export type FreelancerContact = z.infer<typeof FreelancerContactSchema>;
export type CreateFreelancerRequest = z.input<typeof CreateFreelancerRequestSchema>;
export type ParsedCreateFreelancerRequest = z.output<typeof CreateFreelancerRequestSchema>;
export type UpdateFreelancerRequest = z.input<typeof UpdateFreelancerRequestSchema>;
export type ParsedUpdateFreelancerRequest = z.output<typeof UpdateFreelancerRequestSchema>;
export type PublicFreelancer = z.infer<typeof PublicFreelancerSchema>;
export type OwnerFreelancer = z.infer<typeof OwnerFreelancerSchema>;
export type PublicFreelancerResponse = z.infer<typeof PublicFreelancerResponseSchema>;
export type PublicFreelancersResponse = z.infer<typeof PublicFreelancersResponseSchema>;
export type OwnerFreelancerResponse = z.infer<typeof OwnerFreelancerResponseSchema>;
export type OwnerFreelancersResponse = z.infer<typeof OwnerFreelancersResponseSchema>;
