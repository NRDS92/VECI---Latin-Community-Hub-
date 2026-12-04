import {
  CommunityGeographicScopeSchema,
  CreateCommunityFoundationRequestSchema,
  UpdateCommunityFoundationRequestSchema,
  type CommunityGeographicScope,
} from "@ndrs92/contracts";
import { AppError } from "../../shared/errors/AppError";
import { withAccountTransaction } from "../users/active-account-lock";
import { CommunityMembership, type ICommunity } from "./community.models";
import { toOwnerCommunity, toPublicCommunity } from "./community.mapper";
import {
  applyCommunityProfileUpdate,
  createCommunityRecord,
  findPublicCommunity,
  requireManager,
  requireManagerForWrite,
} from "./community.service";

import type { VerifiedCommunityAnchor } from './community-geoapify.references';
import { matchesCommunityGeography } from "./community-discover.metadata";

type Anchor = Pick<ICommunity, 'cityId' | 'country'>;

export interface CommunityFoundationReferenceData {
  resolveAnchor(anchor: Anchor): { countryCode: string; subdivisionCode?: string; verifiedAnchor?: VerifiedCommunityAnchor } | undefined;
  hasCountry(countryCode: string): boolean;
  canonicalCity?(cityKey: string): string | undefined;
  hasCategory(categoryId: string): boolean;
}

const validateMetadata = (anchor: Anchor, scope: CommunityGeographicScope | undefined | null, category: string | undefined | null,
  data?: CommunityFoundationReferenceData,
) => {
  if ((scope || category) && !data) {
    throw new AppError("Community reference data is unavailable", 503, "COMMUNITY_REFERENCE_DATA_UNAVAILABLE");
  }
  if (scope && !matchesCommunityGeography(scope, anchor, data)) {
    throw new AppError("Community scope does not match the reference location or supported geography", 400, "INVALID_COMMUNITY_GEOGRAPHY");
  }
  if (category && !data?.hasCategory(category)) {
    throw new AppError("Community category is not supported", 400, "INVALID_COMMUNITY_CATEGORY");
  }
};

export const foundationFields = (community: Pick<ICommunity, "cityId" | "country" | "geographicScope" | "categoryId" | "description">, data?: CommunityFoundationReferenceData) => {
  const scope = CommunityGeographicScopeSchema.safeParse(community.geographicScope);
  const geographyNeedsReconciliation = community.geographicScope !== undefined &&
    (!scope.success || !matchesCommunityGeography(scope.data, community, data));
  const summary = community.description?.replace(/\s+/gu, " ").trim()
    .slice(0, 160).replace(/[\uD800-\uDBFF]$/u, "").trimEnd();
  return {
    projection: {
      ...(community.categoryId && data?.hasCategory(community.categoryId) ? { categoryId: community.categoryId } : {}),
      ...(scope.success && !geographyNeedsReconciliation ? { geographicScope: scope.data } : {}),
      ...(summary ? { summary } : {}),
    },
    geographyNeedsReconciliation,
  };
};

const ownerProjection = (community: ICommunity, data?: CommunityFoundationReferenceData) => {
  const { projection, geographyNeedsReconciliation } = foundationFields(community, data);
  return {
    ...toOwnerCommunity(community),
    ...projection,
    ...(geographyNeedsReconciliation ? { geographyNeedsReconciliation: true } : {}),
  };
};

export const createCommunityFoundation = async (input: unknown, userId: string, references?: CommunityFoundationReferenceData) => {
  const data = CreateCommunityFoundationRequestSchema.parse(input);
  validateMetadata(data, data.geographicScope, data.categoryId, references);
  const verifiedAnchor = references?.resolveAnchor(data)?.verifiedAnchor;
  return ownerProjection(await createCommunityRecord(data, userId, verifiedAnchor), references);
};

export const updateCommunityFoundation = async (
  communityId: string, userId: string, input: unknown, references?: CommunityFoundationReferenceData,
) => {
  const { geographicScope, categoryId, ...profile } = UpdateCommunityFoundationRequestSchema.parse(input);
  return withAccountTransaction(userId, async (session) => {
    const community = await requireManagerForWrite(communityId, userId, session);

    let verifiedAnchor: VerifiedCommunityAnchor | undefined;
    if (geographicScope !== undefined || profile.cityId !== undefined || profile.country !== undefined) {
      const anchor = { cityId: profile.cityId ?? community.cityId, country: profile.country ?? community.country };
      const scope = geographicScope === undefined ? community.geographicScope : geographicScope;
      validateMetadata(anchor, scope, undefined, references);
      verifiedAnchor = references?.resolveAnchor(anchor)?.verifiedAnchor;
    }
    validateMetadata(community, undefined, categoryId, references);
    applyCommunityProfileUpdate(community, profile);
    if (verifiedAnchor) community.verifiedAnchor = verifiedAnchor;
    if (geographicScope !== undefined) community.geographicScope = geographicScope ?? undefined;
    if (categoryId !== undefined) community.categoryId = categoryId ?? undefined;
    await community.save({ session });
    return ownerProjection(community, references);
  });
};

export const getOwnerCommunityFoundation = async (id: string, userId: string, references?: CommunityFoundationReferenceData) => {
  const { community } = await requireManager(id, userId);
  return ownerProjection(community, references);
};

export const getPublicCommunityFoundation = async (slug: string, references?: CommunityFoundationReferenceData) => {
  const { community, slug: canonicalSlug } = await findPublicCommunity(slug);
  return { ...toPublicCommunity(community), slug: canonicalSlug, ...foundationFields(community, references).projection };
};
