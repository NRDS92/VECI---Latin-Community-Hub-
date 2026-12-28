import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import app from "../../app";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Event } from "../events/event.model";
import { User } from "../users/user.model";
import { Business } from "../business/business.model";
import { Community, CommunityMembership } from "../community/community.models";
import { getOrganizerEventAnalytics } from "./eventOrganizerAnalytics.service";
import { EventEngagementDay } from "./eventEngagementDay.model";
import { EventAnalytics } from "./eventAnalytics.model";
import { cancelEventAttendance, registerForEvent, trackEventAction } from "./eventAnalytics.service";

jest.setTimeout(60_000);

let mongo: MongoMemoryReplSet;
const eventId = new mongoose.Types.ObjectId();
const userId = new mongoose.Types.ObjectId();

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri(), { dbName: "veci_event_engagement" });
  await Promise.all([Event.init(), EventAnalytics.init(), EventEngagementDay.init(), User.init()]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  await Promise.all([Event.deleteMany({}), EventAnalytics.deleteMany({}), EventEngagementDay.deleteMany({}), User.deleteMany({})]);
  await User.create({ _id: userId, name: "Fixture", email: "evt-fixture@example.test", provider: "google", providerId: "evt-fixture" });
  await Event.collection.insertOne({
    _id: eventId, status: "active", moderation: { status: "APPROVED" },
    stats: { views: 7, attendees: 0 },
  });
});

it("serializes repeated confirmations and cancellations and preserves the attendance counter", async () => {
  const confirm = () => registerForEvent(String(eventId), String(userId));
  const cancel = () => cancelEventAttendance(String(eventId), String(userId));
  const confirmations = await Promise.all([confirm(), confirm(), confirm()]);
  expect(confirmations.filter(({ already }) => !already)).toHaveLength(1);
  expect(await EventAnalytics.countDocuments({ eventId, action: "attend" })).toBe(1);
  expect((await Event.findById(eventId))?.stats.attendees).toBe(1);
  await Promise.all([cancel(), cancel(), cancel()]);
  expect(await EventAnalytics.countDocuments({ eventId, action: "attend" })).toBe(0);
  expect((await Event.findById(eventId))?.stats.attendees).toBe(0);
  expect(await EventEngagementDay.findOne({ eventId }).lean()).toMatchObject({ confirmations: 1, cancellations: 1 });
});

it("counts the authenticated viewer once, preserves historical totals and separates anonymous views", async () => {
  const view = { eventId: String(eventId), userId: String(userId), action: "view" as const };
  const views = await Promise.all([trackEventAction(view), trackEventAction(view)]);
  expect(views.filter(({ already }) => !already)).toHaveLength(1);
  expect(await trackEventAction({ eventId: view.eventId, action: "view" })).toEqual({ already: false, views: 9 });
  expect(await EventAnalytics.countDocuments({ eventId, action: "view" })).toBe(1);
  await Event.updateOne({ _id: eventId }, { status: "blocked" });
  await expect(trackEventAction(view)).rejects.toMatchObject({ statusCode: 404 });
  expect((await Event.findById(eventId))?.stats.views).toBe(9);
});

it("restricts organizer analytics and computes conversion on the authenticated-viewer cohort", async () => {
  const organizerId = new mongoose.Types.ObjectId();
  await Event.collection.updateOne({ _id: eventId }, { $set: { title: "Test Event", createdBy: organizerId } });
  await trackEventAction({ eventId: String(eventId), userId: String(userId), action: "view" });
  await registerForEvent(String(eventId), String(userId));
  await expect(getOrganizerEventAnalytics(String(eventId), String(userId))).rejects.toMatchObject({ statusCode: 404 });
  expect(await getOrganizerEventAnalytics(String(eventId), String(organizerId))).toMatchObject({
    totalViews: 8, uniqueAuthenticatedViewers: 1, currentConfirmedAttendees: 1,
    authenticatedAttendanceConversionRate: 1,
    timeline: { timezone: "UTC", retainedHistory: [{ authenticatedViews: 1, retainedConfirmations: 1 }], recordedDays: [{ authenticatedViews: 1, confirmations: 1 }] },
  });
});

it("revalidates canonical Business and Community organizer management", async () => {
  const organizerId = new mongoose.Types.ObjectId();
  const entityId = new mongoose.Types.ObjectId();
  await Business.collection.insertOne({ _id: entityId, owner: organizerId });
  try {
    await Event.collection.updateOne({ _id: eventId }, { $set: { organizer: { type: "business", id: entityId } } });
    await expect(getOrganizerEventAnalytics(String(eventId), String(organizerId))).resolves.toMatchObject({ uniqueAuthenticatedViewers: 0 });
    await expect(getOrganizerEventAnalytics(String(eventId), String(userId))).rejects.toMatchObject({ statusCode: 404 });
    await Community.collection.insertOne({ _id: entityId, owner: organizerId, lifecycleState: "owned" });
    await CommunityMembership.collection.insertOne({ communityId: entityId, userId, role: "admin", status: "active" });
    await Event.collection.updateOne({ _id: eventId }, { $set: { organizer: { type: "community", id: entityId } } });
    await expect(getOrganizerEventAnalytics(String(eventId), String(userId))).resolves.toMatchObject({ currentConfirmedAttendees: 0 });
    await CommunityMembership.collection.updateOne({ communityId: entityId, userId }, { $set: { status: "banned" } });
    await expect(getOrganizerEventAnalytics(String(eventId), String(userId))).rejects.toMatchObject({ statusCode: 404 });
  } finally {
    await Promise.all([Business.deleteOne({ _id: entityId }), Community.deleteOne({ _id: entityId }), CommunityMembership.deleteMany({ communityId: entityId })]);
  }
});

it("serves authenticated attendance, current status and private organizer analytics through the real routes", async () => {
  await Event.collection.updateOne({ _id: eventId }, { $set: { title: "Test Event", createdBy: userId } });
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    const url = "http://127.0.0.1:" + port + "/api/v1/events/" + String(eventId);
    const headers = { Authorization: "Bearer " + jwt.sign({ userId: String(userId) }, process.env.JWT_SECRET!) };
    expect((await fetch(url + "/analytics")).status).toBe(401);
    const anonymous = await fetch(url + "/view", { method: "POST" });
    expect(anonymous.status).toBe(200);
    expect((await fetch(url + "/view", { method: "POST" })).status).toBe(429);
    expect((await fetch(url + "/view", { method: "POST", headers })).status).toBe(200);
    const attendance = await fetch(url + "/attend", { method: "POST", headers });
    expect(await attendance.json()).toMatchObject({ success: true, data: { attendees: 1 } });
    const status = await fetch(url, { headers });
    expect(await status.json()).toMatchObject({ data: { userContext: { isAttending: true } } });
    const analytics = await fetch(url + "/analytics", { headers });
    expect(analytics.headers.get("cache-control")).toBe("private, no-store");
    expect(await analytics.json()).toMatchObject({ data: {
      uniqueAuthenticatedViewers: 1, currentConfirmedAttendees: 1, authenticatedAttendanceConversionRate: 1,
      timeline: { recordedDays: [{ anonymousViews: 1, authenticatedViews: 1, confirmations: 1, cancellations: 0 }] },
    } });
    const gate = "VECI_AUDIENCE_ANALYTICS_ISOLATED_TEST";
    const audienceUrl = url + "/analytics?audience=1";
    const legacy = await (await fetch(audienceUrl, { headers })).json();
    expect(legacy).not.toMatchObject({ data: { audience: expect.anything() } });
    process.env[gate] = "true";
    try {
      expect((await fetch(audienceUrl)).status).toBe(401);
      const outsider = await User.create({ name: "Outsider", email: "evt-outsider@example.test", provider: "google" });
      const outsiderHeaders = { Authorization: "Bearer " + jwt.sign({ userId: String(outsider._id) }, process.env.JWT_SECRET!) };
      expect((await fetch(audienceUrl, { headers: outsiderHeaders })).status).toBe(404);
      const first = await (await fetch(audienceUrl, { headers })).json();
      const partition = { nationality: { status: "suppressed" }, residenceCity: { status: "suppressed" } };
      expect(first).toEqual({ success: true, data: { ...(legacy as { data: object }).data,
        audience: { viewers: partition, attendees: partition },
      } });
      await User.collection.updateOne({ _id: userId }, { $set: { nationalityCountryCode: "DE", cityId: "fixture-berlin" } });
      expect(await (await fetch(audienceUrl + "&cityId=fixture-berlin&cohort=attendees", { headers })).json()).toEqual(first);
      await User.collection.updateOne({ _id: userId }, { $set: { "audienceAnalyticsConsent.status": "withdrawn" } });
      expect(await (await fetch(audienceUrl, { headers })).json()).toEqual(first);
      expect(await (await fetch(url + "/analytics", { headers })).json()).toEqual(legacy);
    } finally {
      delete process.env[gate];
    }
    const cancelled = await fetch(url + "/attend", { method: "DELETE", headers });
    expect(await cancelled.json()).toMatchObject({ data: { attendees: 0, isAttending: false } });
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
