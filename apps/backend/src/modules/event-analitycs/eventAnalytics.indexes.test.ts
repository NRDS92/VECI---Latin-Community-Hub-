import mongoose, { Types } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { ensureRequiredIndexes } from "../../config/database-indexes";
import { EventAnalytics, EVENT_AUDIENCE_WINDOW_INDEX } from "./eventAnalytics.model";

jest.setTimeout(60_000);

it("provisions the Event action window index without replacing participation uniqueness", async () => {
  const mongo = await MongoMemoryServer.create();
  try {
    await mongoose.connect(mongo.getUri(), { autoIndex: false });
    const collection = EventAnalytics.collection;
    const eventId = new Types.ObjectId();
    const actions = ["view", "attend"] as const;
    const cutoff = new Date("2026-01-01T00:00:00Z");
    const users = Array.from({ length: 3000 }, () => new Types.ObjectId());
    await collection.insertMany(actions.flatMap(action => users.map((userId, index) => ({
      eventId, userId, action,
      createdAt: index < 300 ? cutoff : new Date("2025-01-01T00:00:00Z"),
    }))));

    const uniqueIndex = "eventId_1_userId_1_action_1";
    await collection.createIndex({ eventId: 1, userId: 1, action: 1 }, { unique: true });
    await ensureRequiredIndexes();
    await ensureRequiredIndexes();

    const indexes = await collection.indexes();
    expect(indexes).toContainEqual(expect.objectContaining({
      name: uniqueIndex, key: { eventId: 1, userId: 1, action: 1 }, unique: true,
    }));
    const windowIndex = indexes.find(index => index.name === EVENT_AUDIENCE_WINDOW_INDEX);
    expect(windowIndex?.key).toEqual({ eventId: 1, action: 1, createdAt: 1 });
    expect(windowIndex?.unique).not.toBe(true);
    await expect(collection.insertOne({ eventId, userId: users[0]!, action: "attend", createdAt: cutoff }))
      .rejects.toMatchObject({ code: 11000 });

    for (const action of actions) {
      const match = { eventId, action, createdAt: { $gte: cutoff, $lte: cutoff } };
      const pipeline = [{ $match: match }, { $group: { _id: "$userId", lastInteraction: { $max: "$createdAt" } } }];
      const explain = async (hint?: string) => {
        const result = await mongoose.connection.db!.command({
          explain: { aggregate: collection.name, pipeline, cursor: {}, ...(hint && { hint }) },
          verbosity: "executionStats",
        });
        return result.stages?.find((stage: { $cursor?: unknown }) => stage.$cursor)?.$cursor ?? result;
      };
      const chosen = await explain();
      expect(JSON.stringify(chosen.queryPlanner.winningPlan)).toContain(EVENT_AUDIENCE_WINDOW_INDEX);
      const baseline = (await explain(uniqueIndex)).executionStats;
      const proposed = (await explain(EVENT_AUDIENCE_WINDOW_INDEX)).executionStats;
      expect(proposed.nReturned).toBe(300);
      expect(proposed.nReturned).toBe(baseline.nReturned);
      expect(proposed.totalDocsExamined).toBeLessThan(baseline.totalDocsExamined);
      const sorted = [...pipeline, { $sort: { _id: 1 } }];
      expect(await collection.aggregate(sorted, { hint: EVENT_AUDIENCE_WINDOW_INDEX }).toArray())
        .toEqual(await collection.aggregate(sorted, { hint: uniqueIndex }).toArray());
    }
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
});
