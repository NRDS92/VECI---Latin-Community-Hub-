import { z } from "zod";
import {
  CreateCommunityRequestSchema,
  OwnerCommunitySchema,
  PublicCommunitySchema,
  UpdateCommunityRequestSchema,
} from "./community.schema.js";

// Transport syntax only. The Backend verifies these identifiers against approved reference data.
const countryCode = z.string().trim().regex(/^[A-Za-z]{2}$/).toUpperCase();
const subdivisionCode = z.string().trim().min(1).max(120);
const categoryId = z.string().trim().min(1).max(120);

export const CommunityGeographicScopeSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("local"), countryCode }),
  z.strictObject({ kind: z.literal("regional"), countryCode, subdivisionCode }),
  z.strictObject({ kind: z.literal("national"), countryCode }),
  z.strictObject({
    kind: z.literal("international"),
    // Two ASCII letters have 26² distinct values. Product may establish a lower limit.
    countryCodes: z.array(countryCode).min(2).max(26 ** 2)
      .refine((codes) => new Set(codes).size === codes.length, "Country codes must be distinct"),
  }),
]);

const foundationFields = {
  categoryId: categoryId.optional(),
  geographicScope: CommunityGeographicScopeSchema.optional(),
};

export const CreateCommunityFoundationRequestSchema =
  CreateCommunityRequestSchema.extend(foundationFields);

// Omitted fields retain their values. Null clears only the two Foundation fields.
export const UpdateCommunityFoundationRequestSchema = UpdateCommunityRequestSchema.safeExtend({
  categoryId: categoryId.nullable().optional(),
  geographicScope: CommunityGeographicScopeSchema.nullable().optional(),
}).refine(
  (value) => Object.values(value).some((field) => field !== undefined),
  "At least one field must be updated",
);

const foundationProjection = {
  ...foundationFields,
  summary: z.string().trim().min(1).max(160).optional(),
};
const hasSummarySource = ({ summary, description }: { summary?: string; description?: string }) =>
  summary === undefined || Boolean(description?.trim());
const summaryIssue = { path: ["summary"], message: "A summary requires a description" };

export const PublicCommunityFoundationSchema = PublicCommunitySchema
  .extend(foundationProjection)
  .refine(hasSummarySource, summaryIssue);

export const OwnerCommunityFoundationSchema = OwnerCommunitySchema.extend({
  ...foundationProjection,
  geographyNeedsReconciliation: z.literal(true).optional(),
}).refine(hasSummarySource, summaryIssue).refine(
  (value) => value.geographyNeedsReconciliation !== true || value.geographicScope === undefined,
  { path: ["geographicScope"], message: "Omit effective scope while geography needs reconciliation" },
);

export const PublicCommunityFoundationResponseSchema = z.strictObject({
  success: z.literal(true),
  data: PublicCommunityFoundationSchema,
});
export const OwnerCommunityFoundationResponseSchema = z.strictObject({
  success: z.literal(true),
  data: OwnerCommunityFoundationSchema,
});

export type CommunityGeographicScope = z.infer<typeof CommunityGeographicScopeSchema>;
export type CreateCommunityFoundationRequest = z.input<typeof CreateCommunityFoundationRequestSchema>;
export type ParsedCreateCommunityFoundationRequest = z.output<typeof CreateCommunityFoundationRequestSchema>;
export type UpdateCommunityFoundationRequest = z.input<typeof UpdateCommunityFoundationRequestSchema>;
export type ParsedUpdateCommunityFoundationRequest = z.output<typeof UpdateCommunityFoundationRequestSchema>;
export type PublicCommunityFoundation = z.infer<typeof PublicCommunityFoundationSchema>;
export type OwnerCommunityFoundation = z.infer<typeof OwnerCommunityFoundationSchema>;
export type PublicCommunityFoundationResponse = z.infer<typeof PublicCommunityFoundationResponseSchema>;
export type OwnerCommunityFoundationResponse = z.infer<typeof OwnerCommunityFoundationResponseSchema>;
