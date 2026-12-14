import mongoose, { Types } from "mongoose";
import { BusinessMenu } from "./business-offer.model";
import { BusinessMenuAsset } from "./business-menu-asset.model";

const retryMs = 60 * 60 * 1000;
const leaseMs = 5 * 60 * 1000;

type Removal = (providerId: string, resourceType: "image" | "raw") => Promise<void>;

/**
 * An isolated maintenance primitive. The verified provider must supply idempotent removal.
 * Any future attachment writer must lock the asset in its menu transaction, require verified
 * state, and reject cleanup_pending. The registry claim is that writer's conflict boundary.
 */
export async function reconcileMenuAssets(remove: Removal, now: Date, limit = 20) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new RangeError("Invalid asset cleanup limit");
  const due = { retainUntil: { $lte: now }, referenceState: { $in: ["staged", "referenced", "cleanup_pending"] } };
  const assets = await BusinessMenuAsset.find(due).select("_id businessId").sort({ retainUntil: 1, _id: 1 }).limit(limit).lean();
  let removed = 0;
  let retried = 0;
  let retained = 0;
  for (const candidate of assets) {
    const session = await mongoose.startSession();
    const lease = new Date(now.getTime() + leaseMs);
    let asset;
    try {
      asset = await session.withTransaction(async () => {
        const scope = { _id: candidate._id, businessId: candidate.businessId, ...due };
        const claimed = await BusinessMenuAsset.findOneAndUpdate(scope,
          { $set: { referenceState: "cleanup_pending", retainUntil: lease } }, { session, returnDocument: "after" }).lean();
        if (!claimed) return null;
        const id = (candidate._id as Types.ObjectId).toHexString();
        const reference = await BusinessMenu.exists({ businessId: candidate.businessId, $or: [
          { "draft.attachments.assetId": id }, { "published.content.attachments.assetId": id },
          { "draft.sections.items.image.assetId": id }, { "published.content.sections.items.image.assetId": id },
        ] }).session(session);
        if (!reference) return claimed;
        await BusinessMenuAsset.updateOne({ _id: candidate._id },
          { $set: { referenceState: "referenced", retainUntil: new Date(now.getTime() + retryMs) } }, { session });
        return null;
      }, { timeoutMS: 5000 });
    } finally {
      await session.endSession();
    }
    if (!asset) { retained++; continue; }
    const claim = { _id: asset._id, businessId: asset.businessId, referenceState: "cleanup_pending", retainUntil: lease };
    try {
      await remove(asset.providerId, asset.resourceType);
      const result = await BusinessMenuAsset.deleteOne(claim);
      removed += result.deletedCount;
    } catch {
      await BusinessMenuAsset.updateOne(claim, { $set: { retainUntil: new Date(now.getTime() + retryMs) } });
      retried++;
    }
  }
  return { removed, retried, retained };
}
