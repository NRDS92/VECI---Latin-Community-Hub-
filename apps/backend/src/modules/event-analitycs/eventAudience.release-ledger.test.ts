import { EventOrganizerAnalyticsAudienceCountsResponseSchema } from "@ndrs92/contracts";
import { publishScheduledAudienceFixture, withheldAudienceCounts } from "../../shared/audience-analytics/audience-scheduled-fixture";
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

it("publishes on successive UTC days only for disjoint synthetic populations", async () => {
  const [left, right] = await Promise.all([connect("audience_daily"), connect("audience_daily")]);
  process.env.VECI_AUDIENCE_ANALYTICS_ISOLATED_TEST = "true";
  try {
    const ledger = createAudienceReleaseLedger(left.db!);
    const other = createAudienceReleaseLedger(right.db!);
    const fixture = (first: number, dimension: "nationality" | "residenceCity", hiddenCount = 4) => ({
      first, last: first + 19,
      cohort: dimension === "nationality" ? "viewers" as const : "attendees" as const,
      dimension,
      categories: dimension === "nationality" ? [{ key: "DE", label: "Germany" }] : [{ key: "city-a", label: "City A" }],
      people: Array.from({ length: 20 }, (_, offset) => ({
        ordinal: first + offset,
        key: offset < 8 ? (dimension === "nationality" ? "DE" : "city-a") : offset < 8 + hiddenCount ? "withheld-a" : "withheld-b",
      })),
    });
    const first = fixture(0, "nationality");
    const day1 = new Date("2026-03-01T23:59:59Z");
    const day2 = new Date("2026-03-02T00:00:00Z");
    const replies = await Promise.all([
      publishScheduledAudienceFixture(ledger, day1, first),
      publishScheduledAudienceFixture(other, day1, fixture(0, "nationality", 5)),
    ]);
    const visible = replies.find((reply) => reply.viewers.nationality.status === "available");
    expect(visible?.viewers.nationality).toEqual({ status: "available", groups: [{ key: "DE", label: "Germany", count: 8 }] });
    expect(replies.filter((reply) => reply.viewers.nationality.status === "suppressed")).toHaveLength(1);
    expect(await publishScheduledAudienceFixture(ledger, day1, fixture(20, "residenceCity"))).toEqual(withheldAudienceCounts());

    await left.close();
    const restarted = await connect("audience_daily");
    const resumed = createAudienceReleaseLedger(restarted.db!);
    expect(await publishScheduledAudienceFixture(resumed, day2, fixture(19, "residenceCity"))).toEqual(withheldAudienceCounts());
    const next = await publishScheduledAudienceFixture(resumed, day2, fixture(20, "residenceCity"));
    expect(next.attendees.residenceCity).toEqual({ status: "available", groups: [{ key: "city-a", label: "City A", count: 8 }] });
    expect(next.viewers).toEqual(withheldAudienceCounts().viewers);
    expect(EventOrganizerAnalyticsAudienceCountsResponseSchema.shape.data.shape.audienceCounts.safeParse(next).success).toBe(true);
    await resumed.retire();
    expect(await publishScheduledAudienceFixture(other, new Date("2026-03-03"), fixture(40, "nationality"))).toEqual(withheldAudienceCounts());
  } finally {
    delete process.env.VECI_AUDIENCE_ANALYTICS_ISOLATED_TEST;
  }
});

it("spends the day even when a small category or complement blocks publication", async () => {
  const connection = await connect("audience_small_daily");
  const ledger = createAudienceReleaseLedger(connection.db!);
  process.env.VECI_AUDIENCE_ANALYTICS_ISOLATED_TEST = "true";
  try {
    const attempt = (day: number, first: number, shown: number) => publishScheduledAudienceFixture(
      ledger,
      new Date(Date.UTC(2026, 2, day)),
      {
        first, last: first + 19, cohort: "viewers", dimension: "nationality",
        categories: [{ key: "DE", label: "Germany" }],
        people: Array.from({ length: 20 }, (_, offset) => ({
          ordinal: first + offset,
          key: offset < shown ? "DE" : "withheld",
        })),
      },
    );
    expect(await attempt(1, 0, 4)).toEqual(withheldAudienceCounts());
    expect(await attempt(1, 20, 8)).toEqual(withheldAudienceCounts());
    expect(await attempt(2, 20, 11)).toEqual(withheldAudienceCounts());
    expect(await attempt(2, 40, 8)).toEqual(withheldAudienceCounts());
    expect((await attempt(3, 40, 8)).viewers.nationality.status).toBe("available");
  } finally {
    delete process.env.VECI_AUDIENCE_ANALYTICS_ISOLATED_TEST;
  }
});
