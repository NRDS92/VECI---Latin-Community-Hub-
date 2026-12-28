import { once } from "node:events";
import type { AddressInfo } from "node:net";
import jwt from "jsonwebtoken";
import app from "../../app";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { User } from "./user.model";
import { getMe, sanitizeUser, updateUser } from "./user.service";

jest.setTimeout(60_000);

let mongo: MongoMemoryServer;
const toggle = "VECI_AUDIENCE_ANALYTICS_ISOLATED_TEST";
const accepted = { decision: "accept" as const, version: "ana-001-review" };
const withdrawn = { ...accepted, decision: "withdraw" as const };

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "veci_consent_fixture" });
});
afterEach(() => {
  delete process.env[toggle];
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

it("persists one private consent record, preserves duplicate acceptance, and supports withdrawal and reacceptance", async () => {
  const user = await User.create({ name: "Fixture", email: "consent@example.test", provider: "google" });
  const id = String(user._id);

  expect(await getMe(id)).not.toHaveProperty("audienceAnalyticsConsent");
  await expect(updateUser(id, { audienceAnalyticsConsent: accepted })).rejects.toThrow("Unsupported");
  process.env[toggle] = "true";
  expect(await getMe(id)).toMatchObject({ audienceAnalyticsConsent: null });
  await expect(updateUser(id, { audienceAnalyticsConsent: { ...accepted, version: "legacy" } })).rejects.toThrow("Unsupported");
  await Promise.all([
    updateUser(id, { audienceAnalyticsConsent: accepted }),
    updateUser(id, { audienceAnalyticsConsent: accepted }),
  ]);
  const first = await User.findById(id).select("+audienceAnalyticsConsent").orFail();
  expect(first.audienceAnalyticsConsent).toMatchObject({ status: "accepted", version: accepted.version });
  expect(sanitizeUser(first)).not.toHaveProperty("audienceAnalyticsConsent");
  expect((await User.findById(id))?.audienceAnalyticsConsent).toBeUndefined();
  await updateUser(id, { audienceAnalyticsConsent: accepted });
  expect(await getMe(id)).toMatchObject({ audienceAnalyticsConsent: { grantedAt: first.audienceAnalyticsConsent?.grantedAt } });

  expect(await mongoose.connection.db!.collection("audience_release_fences").findOne()).toBeNull();
  await updateUser(id, { audienceAnalyticsConsent: withdrawn });
  expect(await mongoose.connection.db!.collection("audience_release_fences").findOne()).toEqual({
    _id: "audience-disclosure-global", state: "retired",
  });
  expect(await getMe(id)).toMatchObject({
    audienceAnalyticsConsent: { status: "withdrawn", withdrawnAt: expect.any(Date) },
  });
  await updateUser(id, { audienceAnalyticsConsent: accepted });
  expect(await getMe(id)).toMatchObject({ audienceAnalyticsConsent: { status: "accepted" } });
  expect((await User.findById(id).select("+audienceAnalyticsConsent"))?.audienceAnalyticsConsent?.withdrawnAt).toBeUndefined();

  await User.updateOne({ _id: id }, { $set: { accountStatus: "pending_deletion" } });
  await expect(updateUser(id, { audienceAnalyticsConsent: withdrawn })).rejects.toThrow("User not found");
});


it("requires authentication and exposes consent only on the enabled private profile route", async () => {
  const user = await User.create({ name: "HTTP Fixture", email: "consent-http@example.test", provider: "google" });
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address() as AddressInfo;
    const url = "http://127.0.0.1:" + address.port + "/api/v1/users/me";
    const headers = {
      Authorization: "Bearer " + jwt.sign({ userId: String(user._id) }, process.env.JWT_SECRET!),
      "Content-Type": "application/json",
    };
    const update = () => fetch(url, { method: "POST", headers, body: JSON.stringify({ audienceAnalyticsConsent: accepted }) });
    expect((await fetch(url)).status).toBe(401);
    expect((await update()).status).toBe(400);
    process.env[toggle] = "true";
    expect((await update()).status).toBe(200);
    expect(await (await fetch(url, { headers })).json()).toMatchObject({
      data: { audienceAnalyticsConsent: { status: "accepted" } },
    });
    delete process.env[toggle];
    const disabled = await (await fetch(url, { headers })).json();
    expect(disabled).toMatchObject({ success: true });
    expect(disabled).not.toMatchObject({ data: { audienceAnalyticsConsent: expect.anything() } });
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

it("validates assigned nationality codes, permits removal and excludes nationality from generic output", async () => {
  const user = await User.create({ name: "Nationality Fixture", email: "nationality@example.test", provider: "google" });
  const id = String(user._id);
  await expect(updateUser(id, { nationalityCountryCode: "DE" })).rejects.toThrow("Unsupported");
  process.env[toggle] = "true";
  for (const code of ["GBR", "ZZ", "XK", "UK", ""]) {
    await expect(updateUser(id, { nationalityCountryCode: code })).rejects.toThrow("Unsupported");
  }
  expect(await updateUser(id, { nationalityCountryCode: " de " })).toMatchObject({ nationalityCountryCode: "DE" });
  const privateUser = await User.findById(id).select("+nationalityCountryCode").orFail();
  expect(privateUser.nationalityCountryCode).toBe("DE");
  expect(sanitizeUser(privateUser)).not.toHaveProperty("nationalityCountryCode");
  expect((await User.findById(id))?.nationalityCountryCode).toBeUndefined();
  expect(await updateUser(id, { nationalityCountryCode: null })).toMatchObject({ nationalityCountryCode: null });
  expect((await User.findById(id).select("+nationalityCountryCode"))?.nationalityCountryCode).toBeUndefined();
});
