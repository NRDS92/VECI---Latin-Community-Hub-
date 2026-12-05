const {randomBytes} = require("node:crypto");
const {MongoMemoryReplSet} = require("mongodb-memory-server");
const mongoose = require("mongoose");

const port = Number(process.env.VECI_LOCAL_API_PORT ?? 5000);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Invalid local API port");

Object.assign(process.env, {
  NODE_ENV: "development",
  LANDING_BASE_URL: "http://127.0.0.1:3000",
  PUBLIC_SITE_URL: "http://127.0.0.1:3000",
  JWT_SECRET: randomBytes(32).toString("hex"),
  RESEND_API_KEY: "re_local_fixture",
  EMAIL_FROM: "veci@example.invalid",
  CLOUDINARY_NAME: "local-fixture",
  CLOUDINARY_API_KEY: "local-fixture",
  CLOUDINARY_API_SECRET: "local-fixture",
  CLOUDINARY_URL: "",
  GOOGLE_WEB_CLIENT_ID: "local-fixture.apps.googleusercontent.com",
});

// Local development has no email, upload, OAuth or provider side effects.
function rejectProviderCall() {
  throw new Error("External provider calls are disabled in local fixture mode");
}
function disableProviders() {
  globalThis.fetch = rejectProviderCall;
  for (const moduleName of ["node:http", "node:https"]) {
    const protocol = require(moduleName);
    protocol.request = rejectProviderCall;
    protocol.get = rejectProviderCall;
  }
}

async function seed() {
  const {Community} = require("../dist/modules/community/community.models");
  const {Publication} = require("../dist/shared/public-content/publication/publication.model");
  const {reconcileCommunityDiscoverBatch} = require("../dist/modules/community/community-discover.reconciliation");
  const {User} = require("../dist/modules/users/user.model");
  const {Event} = require("../dist/modules/events/event.model");
  const bcrypt = require("bcrypt");
  const passwordHash = await bcrypt.hash("LocalFixtureOnly123!", 10);
  const [member] = await User.create([
    {name: "Fixture Member", email: "member@example.test", passwordHash, provider: "email", role: "user", isVerified: true, onboardingCompleted: true},
    {name: "Fixture Admin", email: "admin@example.test", passwordHash, provider: "email", role: "admin", isVerified: true, onboardingCompleted: true},
  ]);
  const owner = member._id;
  await Promise.all([Community.init(), Publication.init()]);
  const rows = [
    {slug: "futbol-latino-koeln", name: "Fútbol Latino Köln", cityId: "Köln", categoryId: "sports"},
    {slug: "musica-latina-berlin", name: "Música Latina Berlín", cityId: "Berlin", categoryId: "culture"},
    {slug: "frankfurt-neighbors", name: "Frankfurt Neighbors", cityId: "Frankfurt", categoryId: "social"},
  ].map(row => ({
    ...row, _id: new mongoose.Types.ObjectId(), country: "Germany", description: "Local development fixture",
    owner, lifecycleState: "owned", status: "active", moderation: {status: "APPROVED"},
    geographicScope: {kind: "local", countryCode: "DE"}, membershipPolicy: "open",
    images: {gallery: []}, contact: {}, interests: [], memberCount: 1,
    createdAt: new Date(), updatedAt: new Date(),
  }));
  await Community.collection.insertMany(rows);
  await Publication.insertMany(rows.map(row => ({
    entityType: "COMMUNITY", entityId: String(row._id), slug: row.slug, status: "PUBLISHED",
  })));
  const event = await Event.create({
    title: "Berlin Fixture Meetup", description: "Local development event",
    slug: "berlin-fixture-meetup", eventType: "community", category: "meetup", cityId: "Berlin",
    address: "Fixture venue", location: {type: "Point", coordinates: [13.405, 52.52]},
    price: {type: "free", currency: "EUR"},
    dateStart: new Date(Date.now() + 7 * 86400000),
    createdBy: owner, organizer: {type: "community", id: rows[1]._id},
    status: "active", moderation: {status: "APPROVED"},
  });
  await Publication.create({entityType: "EVENT", entityId: String(event._id), slug: event.slug, status: "PUBLISHED"});
  await reconcileCommunityDiscoverBatch({apply: true});
}

async function main() {
  const mongo = await MongoMemoryReplSet.create({replSet: {count: 1, args: ["--noscripting"]}});
  disableProviders();
  let server;
  try {
    await mongoose.connect(mongo.getUri(), {dbName: "veci_consolidation_local"});
    const {ensureRequiredIndexes} = require("../dist/config/database-indexes");
    await ensureRequiredIndexes();
    await seed();
    const app = require("../dist/app").default;
    server = await new Promise((resolve, reject) => {
      const http = app.listen(port, "127.0.0.1", () => resolve(http));
      http.on("error", reject);
    });
    console.log(`Local API and disposable MongoDB fixture ready at http://127.0.0.1:${port}`);
    await new Promise(resolve => {
      process.once("SIGINT", resolve);
      process.once("SIGTERM", resolve);
    });
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
