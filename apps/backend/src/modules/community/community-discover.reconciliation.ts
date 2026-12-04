import { Types } from "mongoose";
import { Community } from "./community.models";
import { buildCommunityDiscoverMetadata, DISCOVER_METADATA_VERSION } from "./community-discover.metadata";

export const reconcileCommunityDiscoverBatch = async (
  { after, limit = 100, apply = false }: { after?: string; limit?: number; apply?: boolean } = {},
) => {
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) throw new Error("Limit must be an integer from 1 to 500");
  if (after !== undefined && !/^[a-f0-9]{24}$/i.test(after)) throw new Error("Invalid resume ObjectId");

  const rows = await Community.collection.find(
    { _id: after ? { $type: "objectId", $gt: new Types.ObjectId(after) } : { $type: "objectId" } },
    { projection: { name: 1, cityId: 1, country: 1, geographicScope: 1, "discoverMetadata.version": 1 } },
  ).hint("_id_").sort({ _id: 1 }).limit(limit + 1).toArray();
  const batch = rows.slice(0, limit);
  const stale = batch.filter(({ discoverMetadata }) => discoverMetadata?.version !== DISCOVER_METADATA_VERSION);
  const writes = stale.map(({ _id, name, cityId, country, geographicScope }) => ({
    updateOne: {
      // A newer profile write wins. A subsequent pass retries rows changed by an older writer.
      filter: {
        _id, name, cityId, country, "discoverMetadata.version": { $ne: DISCOVER_METADATA_VERSION },
        $expr: { $eq: [{ $ifNull: ["$geographicScope", null] }, { $literal: geographicScope ?? null }] },
      },
      update: { $set: { discoverMetadata: buildCommunityDiscoverMetadata({ name, cityId, country, geographicScope }) } },
    },
  }));
  const modified = apply && writes.length
    ? (await Community.collection.bulkWrite(writes, { ordered: false })).modifiedCount : 0;
  return {
    scanned: batch.length,
    stale: stale.length,
    modified,
    nextAfter: rows.length > limit ? String(batch[batch.length - 1]._id) : undefined,
  };
};
