import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { createAudienceReleaseLedger } from "../../shared/audience-analytics/audience-release-ledger";
import { createSingleSnapshotReview } from "./eventAudience.disclosure";

jest.setTimeout(60_000);

let mongo: MongoMemoryReplSet;
const connections: mongoose.Connection[] = [];

beforeAll(async () => { mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } }); });
afterAll(async () => {
  await Promise.all(connections.map((connection) => connection.close()));
  await mongo?.stop();
});

async function connect(dbName: string) {
  const connection = await mongoose.createConnection(mongo.getUri(), { dbName }).asPromise();
  connections.push(connection);
  return connection;
}

function overlappingCandidates() {
  const shared = [
    ...Array.from({ length: 16 }, () => "DE"),
    ...Array.from({ length: 7 }, () => "FR"),
    ...Array.from({ length: 8 }, () => "PT"),
  ].map((nationality, id) => ({ id, nationality }));
  return [shared, [...shared, { id: 31, nationality: "DE" }]].map((cohort, index) => {
    const eventId = "fixture-" + index;
    const review = createSingleSnapshotReview({
      eventId, nationality: [{ key: "DE", label: "Germany" }],
    });
    review.evaluate({
      eligible: [{ count: new Set(cohort.map(({ id }) => id)).size }],
      nationalities: ["DE", "FR", "PT"].map((_id) => ({
        _id, count: cohort.filter(({ nationality }) => nationality === _id).length,
      })),
      residenceCities: [],
    });
    return review.read(eventId).viewers.nationality;
  });
}

it("allows only one useful publication across overlapping scopes, clients, and reconnects", async () => {
  const [left, right] = await Promise.all([connect("audience_concurrent"), connect("audience_concurrent")]);
  const candidates = overlappingCandidates();
  expect(candidates.map(({ status }) => status)).toEqual(["available", "available"]);
  const ledgers = [left, right].map((client) => createAudienceReleaseLedger(client.db!));
  const results = await Promise.all(ledgers.map(async (ledger, index) =>
    await ledger.consume() ? candidates[index] : { status: "suppressed" },
  ));
  expect(results.filter(({ status }) => status === "available")).toHaveLength(1);
  expect(results.filter(({ status }) => status === "suppressed")).toHaveLength(1);
  expect(await left.db!.collection("audience_release_fences").findOne()).toEqual({
    _id: "audience-disclosure-global", state: "spent",
  });

  await Promise.all([left.close(), right.close()]);
  const restarted = await connect("audience_concurrent");
  const ledger = createAudienceReleaseLedger(restarted.db!);
  expect(await ledger.consume()).toBe(false);
  await ledger.retire();
  expect(await ledger.consume()).toBe(false);
});

it("retirement blocks an already computed nonempty candidate even on a new client", async () => {
  const retiring = await connect("audience_retired");
  const [candidate] = overlappingCandidates();
  expect(candidate.status).toBe("available");
  await createAudienceReleaseLedger(retiring.db!).retire();
  await retiring.close();
  const reader = await connect("audience_retired");
  expect(await createAudienceReleaseLedger(reader.db!).consume()).toBe(false);
  expect(await reader.db!.collection("audience_release_fences").findOne()).toEqual({
    _id: "audience-disclosure-global", state: "retired",
  });
});

it("leaves a permanent retirement when the first claim races withdrawal", async () => {
  const [writer, reader] = await Promise.all([connect("audience_race"), connect("audience_race")]);
  await Promise.all([
    createAudienceReleaseLedger(writer.db!).retire(),
    createAudienceReleaseLedger(reader.db!).consume(),
  ]);
  expect(await createAudienceReleaseLedger(reader.db!).consume()).toBe(false);
  expect(await reader.db!.collection("audience_release_fences").findOne()).toEqual({
    _id: "audience-disclosure-global", state: "retired",
  });
});
