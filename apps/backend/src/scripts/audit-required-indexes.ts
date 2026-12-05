import { mongo } from "mongoose";
import { startupIndexModels } from "../config/database-indexes";
import { Community, CommunityMembership } from "../modules/community/community.models";
import { EventAnalytics } from "../modules/event-analitycs/eventAnalytics.model";
import { Event } from "../modules/events/event.model";

const maxTimeMS = 30_000;

export const auditRequiredIndexes = async (db: mongo.Db) => {
  const indexes = [];
  for (const model of startupIndexModels) {
    const collection = model.collection.name;
    for (const [pattern, options] of model.schema.indexes()) {
      if (!options.unique) continue;
      const fields = Object.keys(pattern);
      const key = Object.fromEntries(fields.map((field) => [field, { $ifNull: [`$${field}`, null] }]));
      // The audited schema keys are scalar. Array-valued legacy keys require a separate multikey assessment.
      const [malformed] = await db.collection(collection).aggregate([
        { $match: { $expr: { $or: fields.map((field) => ({ $isArray: `$${field}` })) } } },
        { $count: "records" },
      ], { maxTimeMS }).toArray();
      const [result] = await db.collection(collection).aggregate([
        ...(options.partialFilterExpression ? [{ $match: options.partialFilterExpression }] : []),
        ...(options.sparse ? [{ $match: { $or: fields.map((field) => ({ [field]: { $exists: true } })) } }] : []),
        { $group: { _id: key, records: { $sum: 1 } } },
        { $match: { records: { $gt: 1 } } },
        { $facet: {
          totals: [{ $group: { _id: null, groups: { $sum: 1 }, records: { $sum: "$records" } } }],
          sample: [{ $sort: { records: -1 } }, { $limit: 100 }, { $project: { _id: 0, records: 1 } }],
        } },
      ], { maxTimeMS, ...(options.collation ? { collation: options.collation } : {}) }).toArray();
      indexes.push({
        collection, index: options.name ?? Object.entries(pattern).map(([field, order]) => `${field}_${order}`).join("_"),
        fields, duplicateGroups: result?.totals[0]?.groups ?? 0, conflictingRecords: result?.totals[0]?.records ?? 0,
        sampleGroupSizes: (result?.sample ?? []).map(({ records }: { records: number }) => records),
        arrayKeyRecords: malformed?.records ?? 0,
      });
    }
  }

  const counters = [];
  for (const check of [
    { collection: Event.collection.name, edge: EventAnalytics.collection.name, key: "eventId", subject: "userId", filter: { action: "attend" }, counter: "stats.attendees" },
    { collection: Community.collection.name, edge: CommunityMembership.collection.name, key: "communityId", subject: "userId", filter: { status: "active" }, counter: "memberCount" },
  ]) {
    const [result] = await db.collection(check.collection).aggregate([
      { $lookup: {
        from: check.edge, localField: "_id", foreignField: check.key,
        pipeline: [{ $match: check.filter }, { $group: { _id: `$${check.subject}` } }, { $count: "total" }],
        as: "edges",
      } },
      { $match: { $expr: { $ne: [
        { $ifNull: [`$${check.counter}`, 0] },
        { $ifNull: [{ $first: "$edges.total" }, 0] },
      ] } } },
      { $count: "records" },
    ], { maxTimeMS }).toArray();
    counters.push({ collection: check.collection, field: check.counter, inconsistentRecords: result?.records ?? 0 });
  }
  return { indexes, counters };
};

if (require.main === module) {
  void (async () => {
    const uri = process.env.VECI_INDEX_AUDIT_URI ?? "";
    const database = process.env.VECI_INDEX_AUDIT_DB ?? "";
    if (!/^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/?$/.test(uri) || !/^veci_[a-z0-9_]+$/.test(database)) {
      throw new Error("Use a local snapshot with a literal loopback VECI_INDEX_AUDIT_URI and a veci_ database name.");
    }
    const username = process.env.VECI_INDEX_AUDIT_USER;
    const password = process.env.VECI_INDEX_AUDIT_PASSWORD;
    if (Boolean(username) !== Boolean(password)) throw new Error("Provide both audit credentials.");
    const client = new mongo.MongoClient(uri, {
      serverSelectionTimeoutMS: 5_000,
      directConnection: true,
      ...(username && password ? {
        auth: { username, password },
        authSource: process.env.VECI_INDEX_AUDIT_AUTH_SOURCE ?? database,
      } : {}),
    });
    try {
      const result = await auditRequiredIndexes(client.db(database));
      console.log(JSON.stringify(result, null, 2));
      if (result.indexes.some((index) => index.duplicateGroups || index.arrayKeyRecords) ||
          result.counters.some((counter) => counter.inconsistentRecords)) process.exitCode = 2;
    } finally {
      await client.close();
    }
  })().catch(() => {
    console.error("Index audit failed. Verify the isolated loopback URI, database name, read access and query budget.");
    process.exitCode = 1;
  });
}
