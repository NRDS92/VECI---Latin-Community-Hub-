import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { connectDB } from "./database";
import { Community } from "../modules/community/community.models";
import { DISCOVER_PREFIX_INDEX } from "../modules/community/community-discover.metadata";
import { EventAnalytics } from "../modules/event-analitycs/eventAnalytics.model";
import { Event } from "../modules/events/event.model";
import { auditRequiredIndexes } from "../scripts/audit-required-indexes";

jest.setTimeout(60_000);

it("reports redacted duplicate groups and inflated counters, and rejects startup on a required index failure", async () => {
  const repl = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const uri = repl.getUri("veci_index_audit");
  const previous = process.env.MONGO_URI;
  try {
    await mongoose.connect(uri, { autoIndex: false });
    const eventId = new mongoose.Types.ObjectId();
    const userId = new mongoose.Types.ObjectId();
    const participation = { eventId, userId, action: "attend" };
    await Event.collection.insertOne({ _id: eventId, stats: { attendees: 2 } });
    await EventAnalytics.collection.insertMany([{ ...participation }, { ...participation }]);
    const audit = await auditRequiredIndexes(mongoose.connection.db!);
    expect(audit.indexes).toContainEqual(expect.objectContaining({
      collection: EventAnalytics.collection.name, index: "eventId_1_userId_1_action_1",
      duplicateGroups: 1, conflictingRecords: 2, sampleGroupSizes: [2],
    }));
    expect(audit.counters).toContainEqual({
      collection: Event.collection.name, field: "stats.attendees", inconsistentRecords: 1,
    });
    expect(JSON.stringify(audit)).not.toContain(String(userId));
    expect(await EventAnalytics.countDocuments(participation)).toBe(2);

    process.env.MONGO_URI = uri;
    await expect(connectDB()).rejects.toMatchObject({
      message: expect.stringContaining(EventAnalytics.collection.name),
      cause: expect.objectContaining({ code: 11000 }),
    });
    expect(await EventAnalytics.countDocuments(participation)).toBe(2);
    expect(await Community.collection.indexes()).toContainEqual(expect.objectContaining({ name: DISCOVER_PREFIX_INDEX }));
  } finally {
    if (previous === undefined) delete process.env.MONGO_URI;
    else process.env.MONGO_URI = previous;
    await mongoose.disconnect();
    await repl.stop();
  }
});
