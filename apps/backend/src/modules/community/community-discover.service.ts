import { createHmac, timingSafeEqual } from "node:crypto";
import { Types, type PipelineStage } from "mongoose";
import {
  CommunityDiscoverCategorySchema,
  PublicCommunityCardImageUrlSchema,
  normalizeCommunityDiscoverSearch,
  type ParsedCommunityDiscoverQuery,
} from "@ndrs92/contracts";
import { AppError } from "../../shared/errors/AppError";
import { Publication } from "../../shared/public-content/publication/publication.model";
import { Community, type ICommunity } from "./community.models";
import { publicCommunityCriteria, publishedCommunityCriteria } from "./community.service";
import { foundationFields, type CommunityFoundationReferenceData } from "./community-foundation.service";
import { DISCOVER_METADATA_VERSION, DISCOVER_PREFIX_INDEX } from "./community-discover.metadata";

type DiscoverRow = Pick<ICommunity, "_id" | "cityId" | "country" | "name" | "description" | "categoryId" | "geographicScope" | "images"> & { slug: string };

// Under simple collation all UTF-8 strings beginning with the prefix fall in this range.
const prefixRange = (prefix: string) => {
  const characters = Array.from(prefix);
  while (characters.length) {
    const last = characters.pop()!.codePointAt(0)!;
    if (last < 0x10ffff) {
      const successor = String.fromCodePoint(last === 0xd7ff ? 0xe000 : last + 1);
      return { $gte: prefix, $lt: characters.join("") + successor };
    }
  }
  return { $gte: prefix };
};

const requireCurrentMetadata = async () => {
  const stale = await Community.exists({ _id: { $type: "objectId" }, "discoverMetadata.version": { $ne: DISCOVER_METADATA_VERSION } })
    .collation({ locale: "simple" }).hint(DISCOVER_PREFIX_INDEX);
  if (stale) throw new AppError("Community Discover metadata is being reconciled", 503, "COMMUNITY_REFERENCE_DATA_UNAVAILABLE");
};

const invalidCursor = () => new AppError("Invalid Community Discover cursor", 400, "INVALID_CURSOR");

const cursorVersion = "v1";
const signCursor = (id: string, filters: string) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET must be configured");
  return createHmac("sha256", secret)
    .update(JSON.stringify(["community-discover", cursorVersion, id, filters]))
    .digest();
};

const decodeCursor = (cursor: string, filters: string) => {
  const match = /^v1\.([a-f0-9]{64})\.([a-f0-9]{24})$/.exec(cursor);
  if (!match || !timingSafeEqual(Buffer.from(match[1], "hex"), signCursor(match[2], filters))) throw invalidCursor();
  return new Types.ObjectId(match[2]);
};

export const discoverCommunitiesV2 = async (
  query: ParsedCommunityDiscoverQuery, references?: CommunityFoundationReferenceData, useP7 = false, withImage = false,
) => {
  const { categoryId, scopeKind, limit } = query;
  const search = query.search && normalizeCommunityDiscoverSearch(query.search);
  const geography = references?.canonicalCity;
  if ((query.cityId || scopeKind) && !geography) {
    throw new AppError("Community reference data is unavailable", 503, "COMMUNITY_REFERENCE_DATA_UNAVAILABLE");
  }
  const city = query.cityId && geography?.(query.cityId);
  if (query.cityId && !city) throw new AppError("Invalid Community anchor city", 400, "VALIDATION_ERROR");

  const filters = JSON.stringify([city ?? null, categoryId ?? null, scopeKind ?? null, search ?? null]);
  const seek = query.cursor && decodeCursor(query.cursor, filters);
  const usesMetadata = Boolean(city || scopeKind || search);
  if (usesMetadata) await requireCurrentMetadata();
  const pipeline: PipelineStage[] = [
    { $match: {
      ...publicCommunityCriteria,
      lifecycleState: { $in: ["owned", null] },
      owner: { $type: "objectId" },
      _id: seek ? { $type: "objectId", $lt: seek } : { $type: "objectId" },
      ...(categoryId ? { categoryId } : {}),
      ...(usesMetadata ? { "discoverMetadata.version": DISCOVER_METADATA_VERSION } : {}),
      ...(city ? { "discoverMetadata.cityKey": city } : {}),
      ...(scopeKind ? { "discoverMetadata.scopeKind": scopeKind } : {}),
      ...(search ? { "discoverMetadata.name": prefixRange(search) } : {}),
    } },
    { $sort: { _id: -1 } },
    { $project: {
      name: 1, description: 1, cityId: 1, country: 1, categoryId: 1, geographicScope: 1,
      ...(withImage ? { "images.cover": 1, "images.profile": 1 } : {}),
      publicationKey: { $toString: "$_id" },
    } },
  ];

  pipeline.push(
    { $lookup: {
      from: Publication.collection.name,
      localField: "publicationKey",
      foreignField: "entityId",
      pipeline: [
        { $match: { ...publishedCommunityCriteria, slug: { $type: "string", $ne: "" } } },
        { $project: { _id: 0, slug: 1 } },
      ],
      as: "publication",
    } },
    { $unwind: "$publication" },
    { $limit: limit + 1 },
    { $project: {
      name: 1, description: 1, cityId: 1, country: 1, categoryId: 1, geographicScope: 1, slug: "$publication.slug",
      ...(withImage ? { "images.cover": 1, "images.profile": 1 } : {}),
    } },
  );

  const aggregate = Community.aggregate<DiscoverRow>(pipeline).collation({ locale: "simple" });
  if (search) aggregate.hint(DISCOVER_PREFIX_INDEX);
  const rows = await aggregate;
  const items = rows.slice(0, limit).map((row) => {
    const anchor = references?.resolveAnchor(row)?.verifiedAnchor;
    const { projection } = foundationFields(row, references);
    const category = CommunityDiscoverCategorySchema.safeParse(row.categoryId);
    const imageUrl = withImage ? [row.images?.cover, row.images?.profile].find(url => PublicCommunityCardImageUrlSchema.safeParse(url).success) : undefined;
    return {
      ...(imageUrl ? { imageUrl } : {}),
      type: "community" as const,
      id: String(row._id),
      slug: row.slug,
      name: row.name,
      ...(useP7 ? {
        displayLocation: { cityId: row.cityId, country: row.country },
        ...(anchor ? { canonicalCityId: anchor.cityKey } : {}),
      } : {
        cityId: anchor?.cityKey ?? row.cityId,
        country: anchor?.countryCode ?? row.country,
      }),
      ...(category.success ? { categoryId: category.data } : {}),
      ...(projection.geographicScope && (!useP7 || anchor) ? { geographicScope: projection.geographicScope } : {}),
      ...(projection.summary ? { summary: projection.summary } : {}),
    };
  });
  if (rows.length === limit + 1) {
    const id = items[items.length - 1].id;
    const signature = signCursor(id, filters).toString("hex");
    return { items, nextCursor: `${cursorVersion}.${signature}.${id}` };
  }
  return { items };
};
