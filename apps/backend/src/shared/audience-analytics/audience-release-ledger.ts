import mongoose from "mongoose";

type ReleaseFence = { _id: string; state: "spent" | "retired" };
const globalFenceId = "audience-disclosure-global";

export const isolatedAudienceEnabled = () =>
  process.env.NODE_ENV === "test" && process.env.VECI_AUDIENCE_ANALYTICS_ISOLATED_TEST === "true";

export function createAudienceReleaseLedger(db: NonNullable<typeof mongoose.connection.db>) {
  const ledger = db.collection<ReleaseFence>("audience_release_fences");
  const options = { writeConcern: { w: "majority" as const }, timeoutMS: 3000 };
  return {
    async consume(): Promise<boolean> {
      // The collection's built-in unique _id index serializes all domains.
      // An uncertain write is treated as spent, so a caller cannot retry it.
      try {
        await ledger.insertOne({ _id: globalFenceId, state: "spent" }, options);
        return true;
      } catch {
        return false;
      }
    },
    async retire(): Promise<void> {
      const key = { _id: globalFenceId };
      const update = { $set: { state: "retired" as const } };
      try {
        await ledger.updateOne(key, update, { ...options, upsert: true });
      } catch (error) {
        if (!(error instanceof mongoose.mongo.MongoServerError) || error.code !== 11000) throw error;
        // A concurrent first claim created the singleton before our upsert.
        const result = await ledger.updateOne(key, update, options);
        if (result.matchedCount !== 1) throw error;
      }
    },
  };
}

export async function retireIsolatedAudienceReleases(): Promise<void> {
  if (!isolatedAudienceEnabled()) return;
  const db = mongoose.connection.db;
  if (!db) throw new Error("Audience release ledger is unavailable");
  await createAudienceReleaseLedger(db).retire();
}
