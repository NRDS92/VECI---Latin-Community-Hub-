import { createSingleSnapshotReview } from "./eventAudience.disclosure";
import mongoose, { Types } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { BusinessFollow } from "../business/business-follow.model";
import { CommunityMembership } from "../community/community.models";
import { audienceCountStages, type InternalAudienceCounts } from "../../shared/audience-analytics/audience-count-stages";
import { User } from "../users/user.model";
import { ensureRequiredIndexes } from "../../config/database-indexes";
import { EVENT_AUDIENCE_WINDOW_INDEX, EventAnalytics } from "./eventAnalytics.model";
import { countIsolatedEventAudience } from "./eventAudience.internal";
import { audiencePolicyVersion } from "../../shared/audience-analytics/audience-eligibility";

jest.setTimeout(60_000);

it("uses current opted-in profiles and only scoped, in-window, post-consent interactions", async () => {
  const mongo = await MongoMemoryServer.create();
  const gate = "VECI_AUDIENCE_ANALYTICS_ISOLATED_TEST";
  try {
    await mongoose.connect(mongo.getUri(), { dbName: "veci_event_audience_fixture", autoIndex: false });
    const [visitor, missing, withdrawn, deleted, early, expired] = Array.from({ length: 6 }, () => new Types.ObjectId());
    const consent = { status: "accepted", version: audiencePolicyVersion, grantedAt: new Date("2025-01-01") };
    const profiles = [visitor, missing, withdrawn, early, expired];
    await User.collection.insertMany(profiles.map((_id) => ({
      _id, email: String(_id) + "@example.test", accountStatus: "active",
      ...(_id === visitor && { nationalityCountryCode: "DE", cityId: "fixture-berlin" }),
      audienceAnalyticsConsent: _id === withdrawn
        ? { ...consent, status: "withdrawn", withdrawnAt: new Date("2026-03-01") }
        : { ...consent, grantedAt: _id === early ? new Date("2026-04-01") : consent.grantedAt },
    })));
    const eventId = new Types.ObjectId();
    const now = new Date("2026-06-01");
    await EventAnalytics.collection.insertMany([
      ...[visitor, withdrawn, deleted, early, expired].map((userId) => ({
        eventId, userId, action: "view" as const,
        createdAt: new Date(userId === expired ? "2025-04-01" : "2026-03-01"),
      })),
      { eventId: new Types.ObjectId(), userId: missing, action: "view", createdAt: new Date("2026-03-01") },
      { eventId, userId: missing, action: "attend", createdAt: new Date("2026-03-01") },
    ]);

    expect(await countIsolatedEventAudience(eventId, "view", now)).toBeUndefined();
    process.env[gate] = "true";
    expect(await countIsolatedEventAudience(eventId, "view", now)).toEqual({
      eligible: [{ count: 1 }],
      nationalities: [{ _id: "DE", count: 1 }],
      residenceCities: [{ _id: "fixture-berlin", count: 1 }],
    });
    expect(await countIsolatedEventAudience(eventId, "attend", now)).toEqual({
      eligible: [{ count: 1 }],
      nationalities: [{ _id: null, count: 1 }],
      residenceCities: [{ _id: null, count: 1 }],
    });

    const businessId = new Types.ObjectId();
    const communityId = new Types.ObjectId();
    const interaction = new Date("2026-03-01");
    await BusinessFollow.collection.insertMany([
      { businessId, userId: visitor, createdAt: interaction },
      { businessId: new Types.ObjectId(), userId: missing, createdAt: interaction },
    ]);
    await CommunityMembership.collection.insertMany([
      { communityId, userId: visitor, status: "active", joinedAt: interaction },
      { communityId, userId: missing, status: "banned", joinedAt: interaction },
    ]);
    const stages = audienceCountStages(User.collection.name);
    const [business] = await BusinessFollow.aggregate<InternalAudienceCounts>([
      { $match: { businessId, createdAt: { $gte: new Date("2025-06-01"), $lte: now } } },
      ...stages,
    ]);
    const [community] = await CommunityMembership.aggregate<InternalAudienceCounts>([
      { $match: { communityId, status: "active", joinedAt: { $gte: new Date("2025-06-01"), $lte: now } } },
      { $project: { userId: 1, createdAt: "$joinedAt" } },
      ...stages,
    ]);
    expect(business.eligible).toEqual([{ count: 1 }]);
    expect(community.eligible).toEqual([{ count: 1 }]);
    const benchmarkEvent = new Types.ObjectId();
    const recent = new Date("2026-03-01");
    const benchmarkUsers = Array.from({ length: 3000 }, () => new Types.ObjectId());
    await User.collection.insertMany(benchmarkUsers.slice(0, 300).map((_id, index) => ({
      _id, email: String(_id) + "@example.test", accountStatus: "active",
      nationalityCountryCode: ["DE", "ES", "FR", "PT"][index % 4], cityId: "fixture-city-" + index % 12,
      audienceAnalyticsConsent: index % 5 ? consent : { ...consent, status: "withdrawn" },
    })));
    await EventAnalytics.collection.insertMany(benchmarkUsers.map((userId, index) => ({
      eventId: benchmarkEvent,
      userId,
      action: "view" as const,
      createdAt: index < 300 ? recent : new Date("2024-01-01"),
    })));
    const shape = { eventId: benchmarkEvent, action: "view", createdAt: { $gte: new Date("2025-06-01"), $lte: now } };
    await EventAnalytics.collection.insertMany(benchmarkUsers.map((userId, index) => ({
      ...shape, userId, action: "attend" as const,
      createdAt: index < 300 ? recent : new Date("2024-01-01"),
    })));
    const plan = async (action: "view" | "attend", hint?: string) => {
      const result = await mongoose.connection.db!.command({
        explain: {
          aggregate: EventAnalytics.collection.name,
          pipeline: [{ $match: { ...shape, action } }, ...stages],
          cursor: {},
          ...(hint && { hint }),
        },
        verbosity: "executionStats",
      });
      return result.stages.find((stage: { $cursor?: unknown }) => stage.$cursor)?.$cursor;
    };
    expect((await EventAnalytics.collection.indexes()).map(({ name }) => name)).toEqual(["_id_"]);
    // Exercise the same provisioner used at Backend startup.
    await ensureRequiredIndexes();
    await ensureRequiredIndexes();
    const indexes = await EventAnalytics.collection.indexes();
    expect(indexes).toContainEqual(expect.objectContaining({
      name: "eventId_1_userId_1_action_1", key: { eventId: 1, userId: 1, action: 1 }, unique: true,
    }));
    expect(indexes).toContainEqual(expect.objectContaining({
      name: EVENT_AUDIENCE_WINDOW_INDEX, key: { eventId: 1, action: 1, createdAt: 1 },
    }));
    expect(indexes.find(({ name }) => name === EVENT_AUDIENCE_WINDOW_INDEX)?.unique).not.toBe(true);
    const proposedName = EVENT_AUDIENCE_WINDOW_INDEX;
    for (const action of ["view", "attend"] as const) {
      const baseline = (await plan(action, "eventId_1_userId_1_action_1")).executionStats;
      const proposed = (await plan(action, proposedName)).executionStats;
      const unhinted = await plan(action);
      expect(JSON.stringify(unhinted.queryPlanner.winningPlan)).toContain(proposedName);
      expect(baseline.nReturned).toBe(300);
      expect(proposed.nReturned).toBe(baseline.nReturned);
      expect(proposed.totalDocsExamined).toBeLessThan(baseline.totalDocsExamined);
      console.info("Audience cursor docs examined", action, baseline.totalDocsExamined, proposed.totalDocsExamined);
    }
    const pipeline = [{ $match: shape }, ...stages];
    const aggregateWith = (hint: string) => EventAnalytics.aggregate<InternalAudienceCounts>(pipeline).hint(hint);
    const baseCounts = await aggregateWith("eventId_1_userId_1_action_1");
    expect(await aggregateWith(proposedName)).toEqual(baseCounts);
    expect(baseCounts[0]?.eligible).toEqual([{ count: 240 }]);
    const snapshot = createSingleSnapshotReview({
      eventId: String(benchmarkEvent), nationality: [{ key: "DE", label: "Germany" }, { key: "ES", label: "Spain" }],
    });
    snapshot.evaluate(baseCounts[0]);
    expect(snapshot.read(String(benchmarkEvent)).viewers.nationality).toEqual({
      status: "available", coverage: "undisclosed",
      groups: [{ key: "DE", label: "Germany", count: 60, fraction: 0.25 }, { key: "ES", label: "Spain", count: 60, fraction: 0.25 }],
    });
  } finally {
    delete process.env[gate];
    await mongoose.disconnect();
    await mongo.stop();
  }
});
