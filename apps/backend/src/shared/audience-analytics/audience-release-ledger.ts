import mongoose from "mongoose";

type ReleaseFence = { _id: string; state: "spent" | "retired" | "scheduled"; day?: string; lastPartitionEnd?: number };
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
    async consumeScheduledFixture(now: Date, first: number, last: number): Promise<boolean> {
      if (!isolatedAudienceEnabled() || !Number.isFinite(now.getTime()) ||
          !Number.isSafeInteger(first) || !Number.isSafeInteger(last) || first < 0 || last < first) return false;
      const day = now.toISOString().slice(0, 10);
      try {
        const result = await ledger.updateOne(
          { _id: globalFenceId, state: "scheduled", day: { $lt: day }, lastPartitionEnd: { $lt: first } },
          { $set: { state: "scheduled", day, lastPartitionEnd: last } },
          { ...options, upsert: true },
        );
        return result.modifiedCount === 1 || result.upsertedCount === 1;
      } catch {
        // A conflicting, retired or indeterminate slot cannot be retried.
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
