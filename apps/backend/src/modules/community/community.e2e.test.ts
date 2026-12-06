import { buildCommunityDiscoverMetadata, DISCOVER_METADATA_VERSION, DISCOVER_PREFIX_INDEX } from "./community-discover.metadata";
import { reconcileCommunityDiscoverBatch } from "./community-discover.reconciliation";
import { communityFoundationReferences } from "./community-foundation.references";
import { createCommunityGeographicReferences } from "./community-geoapify.references";
import { once } from "node:events";
import { fork } from "node:child_process";
import { join } from "node:path";
import { createHash } from "node:crypto";
import {
  CommunityEngagementPageSchema,
  CommunityInteractionNotificationPageSchema,
  COMMUNITY_DISCOVER_P7_MEDIA_TYPE,
  COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE,
  CommunityDiscoverImageResponseSchema,
  CommunityDiscoverErrorResponseSchema,
  CommunityDiscoverP7ResponseSchema,
  CommunityDiscoverResponseSchema,
  OwnerCommunitySchema,
  PublicCommunityFoundationResponseSchema,
  PublicCommunitySchema,
} from "@ndrs92/contracts";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import app from "../../app";
import { User } from "../users/user.model";
import { EventAnalytics } from "../event-analitycs/eventAnalytics.model";
import { Event } from "../events/event.model";
import { Business } from "../business/business.model";
import { Freelancer } from "../freelancer/freelancer.model";
import { Community, CommunityComment, CommunityContentReport, CommunityMembership, CommunityNotification, CommunityPollVote, CommunityPost, CommunityPostLike } from "./community.models";
import { CommunityLifecycleRequest } from "./community-lifecycle.model";
import { Publication } from "../../shared/public-content/publication/publication.model";
import { createCommunityPost, notifyCommunityEventPublished, resolveContentReport } from "./community.forum.service";

import { deleteAccountWithReferences } from "../users/account-deletion.service";
import { registerForEvent } from "../event-analitycs/eventAnalytics.service";

import { applyMembershipAction, moderateCommunity } from "./community.service";
import { approveEvent, rejectEvent } from "../admin/events/events.admin.service";
import { approveBusiness, rejectBusiness } from "../admin/business/business.admin.service";
import { moderateFreelancer } from "../freelancer/freelancer.service";
import { MODERATION_REJECTION_REASONS } from "../../shared/constants/moderation";

jest.setTimeout(120_000);

type ApiBody = { success?: boolean; data?: unknown; message?: string; code?: string; details?: Record<string, string | number> };
type TestUser = { id: string; token: string };
let replSet: MongoMemoryReplSet;
let server: Server;
let apiBase = "";

const request = async (method: string, path: string, token?: string, body?: unknown, base = apiBase) => {
  const headers: Record<string, string> = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  return { status: response.status, body: await response.json() as ApiBody };
};

const data = <T>(response: { body: ApiBody }) => response.body.data as T;
const newUser = async (role: "user" | "admin" = "user"): Promise<TestUser> => {
  const unique = new mongoose.Types.ObjectId().toString();
  const user = await User.create({
    name: `E2E ${role}`,
    email: `${unique}@example.test`,
    provider: "google",
    providerId: unique,
    role,
  });
  return {
    id: String(user._id),
    token: jwt.sign({ userId: String(user._id) }, process.env.JWT_SECRET!, { algorithm: "HS256" }),
  };
};

const communityPayload = (name: string, membershipPolicy: "open" | "approval" = "open") => ({
    name,
    description: "Isolated MongoDB replica-set integration fixture",
    interests: ["culture"],
    cityId: "berlin",
    country: "Germany",
    membershipPolicy,
  });

const createCommunity = async (owner: TestUser, membershipPolicy: "open" | "approval") => {
  const response = await request("POST", "/communities", owner.token, communityPayload(
    `E2E Community ${new mongoose.Types.ObjectId().toString().slice(-8)}`,
    membershipPolicy,
  ));
  expect(response.status).toBe(201);
  return data<{ id: string; moderationStatus: string }>(response);
};

const approveCommunity = async (admin: TestUser, communityId: string) => request(
  "POST", `/admin/communities/${communityId}/approve`, admin.token,
);

const createEventBody = (title: string, organizer?: { type: "community" | "business"; id: string }, businessId?: string, eventType: "community" | "official" = "community") => ({
  title,
  description: "Integration test event",
  eventType,
  category: "meetup",
  cityId: "berlin",
  address: "Synthetic test address",
  latitude: 52.52,
  longitude: 13.405,
  dateStart: "2030-05-01T18:00:00.000Z",
  price: { type: "free", currency: "EUR" },
  ...(organizer ? { organizer } : {}),
  ...(businessId ? { businessId } : {}),
});

const eventId = (response: { body: ApiBody }) => {
  const event = data<{ _id?: string; id?: string }>(response);
  const id = event?._id ?? event?.id;
  if (!id) throw new Error("Event create response did not include an ID");
  return id;
};

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 }, instanceOpts: [{ args: ["--noscripting"] }] });
  await mongoose.connect(replSet.getUri(), { dbName: "veci_community_e2e" });
  await Promise.all([
    User.init(), Business.init(), Freelancer.init(), Community.init(), CommunityMembership.init(), CommunityPost.init(), CommunityPostLike.init(), CommunityPollVote.init(), CommunityComment.init(),
    CommunityLifecycleRequest.init(), CommunityNotification.init(), Event.init(), EventAnalytics.init(), Publication.init(),
  ]);
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address() as AddressInfo;
  apiBase = `http://127.0.0.1:${address.port}/api/v1`;
});

afterAll(async () => {
  if (server?.listening) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  await mongoose.disconnect();
  await replSet?.stop();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}), Community.deleteMany({}), CommunityMembership.deleteMany({}), Freelancer.deleteMany({}),
    CommunityPost.deleteMany({}), CommunityPostLike.deleteMany({}), CommunityPollVote.deleteMany({}), CommunityComment.deleteMany({}), CommunityContentReport.deleteMany({}), CommunityNotification.deleteMany({}),
    CommunityLifecycleRequest.deleteMany({}), Event.deleteMany({}), EventAnalytics.deleteMany({}), Business.deleteMany({}), Publication.deleteMany({}),
  ]);
});

it("keeps the text Wall private and enforces publication, reaction, comment and report permissions", async () => {
  const owner = await newUser();
  const platform = await newUser("admin");
  const member = await newUser();
  const outsider = await newUser();
  const community = await createCommunity(owner, "approval");
  expect((await approveCommunity(platform, community.id)).status).toBe(200);
  const base = `/communities/${community.id}`;
  expect((await request("POST", base + "/membership", member.token)).status).toBe(200);
  const created = await request("POST", base + "/posts", owner.token, { text: "Internal retained", type: "announcement" });
  expect(created.status).toBe(201);
  const postId = data<{ id: string }>(created).id;
  const postPath = base + "/posts/" + postId;
  expect((await request("GET", base + "/posts?view=wall")).status).toBe(401);
  expect((await fetch(apiBase + "/public" + base + "/posts")).status).toBe(404);
  expect((await request("GET", base + "/posts?view=wall", member.token)).status).toBe(403);
  expect((await request("PUT", postPath + "/like", member.token)).status).toBe(403);
  expect((await request("GET", postPath + "/comments", outsider.token)).status).toBe(403);
  expect((await request("PATCH", base + "/membership/" + member.id, owner.token, { action: "approve" })).status).toBe(200);
  expect((await request("POST", base + "/posts", member.token, { type: "announcement", text: "Denied" })).status).toBe(403);
  expect((await request("POST", base + "/posts", member.token, { visibility: "public", text: "Denied" })).status).toBe(400);
  expect((await request("POST", base + "/posts", member.token, { images: ["https://example.test/blocked.png"], text: "Denied" })).status).toBe(403);
  const authored = await request("POST", base + "/posts", member.token, { text: "Second post" });
  expect(authored.status).toBe(201);
  const authoredId = data<{ id: string }>(authored).id;
  const authoredPath = base + "/posts/" + authoredId;
  expect((await request("PATCH", authoredPath, outsider.token, { text: "Denied" })).status).toBe(403);
  expect((await request("PATCH", authoredPath, member.token, { text: "Edited" })).status).toBe(200);
  expect((await request("PATCH", authoredPath, member.token, { images: ["https://example.test/blocked.png"] })).status).toBe(403);
  const first = await request("GET", base + "/posts?view=wall&limit=1", member.token);
  expect(data(first)).toMatchObject({ items: [{ id: authoredId, text: "Edited" }], nextCursor: authoredId });
  await CommunityPost.updateOne({ _id: postId }, { $set: { images: ["https://example.test/legacy.png"] } });
  const second = await request("GET", base + "/posts?view=wall&limit=1&cursor=" + authoredId, member.token);
  expect(data(second)).toMatchObject({ items: [{ id: postId, text: "Internal retained", images: [] }] });
  const legacy = await request("GET", base + "/posts", member.token);
  expect(data(legacy)).not.toHaveProperty("reactions");

  const likes = await Promise.all([
    request("PUT", postPath + "/like", member.token),
    request("PUT", postPath + "/like", member.token),
    request("PUT", postPath + "/like", owner.token),
  ]);
  expect(likes.map(like => like.status)).toEqual([200, 200, 200]);
  expect(await CommunityPostLike.countDocuments({ postId })).toBe(2);
  expect(data(await request("GET", base + "/posts?view=wall", member.token))).toMatchObject({
    reactions: { [postId]: { count: 2, liked: true }, [authoredId]: { count: 0, liked: false } },
  });
  expect(data(await request("DELETE", postPath + "/like", member.token))).toEqual({ count: 1, liked: false });
  expect(data(await request("DELETE", postPath + "/like", member.token))).toEqual({ count: 1, liked: false });
  const comment = await request("POST", postPath + "/comments", member.token, { text: "Review this comment" });
  expect(comment.status).toBe(201);
  const commentId = data<{ id: string }>(comment).id;
  expect(data(await request("GET", postPath + "/comments", owner.token))).toMatchObject({ items: [{ id: commentId }] });
  const report = await request("POST", base + "/reports", member.token, { targetType: "comment", targetId: commentId, reason: "spam" });
  expect(report.status).toBe(201);
  const reportId = data<{ id: string }>(report).id;
  expect((await request("GET", base + "/reports?view=wall", member.token)).status).toBe(403);
  expect(data(await request("GET", base + "/reports?view=wall", owner.token))).toMatchObject({
    previews: { [reportId]: "Review this comment" },
  });
  const hide = { targetType: "comment", targetId: commentId, status: "hidden" };
  expect((await request("POST", base + "/moderate-content", member.token, hide)).status).toBe(403);
  expect((await request("POST", base + "/moderate-content", owner.token, hide)).status).toBe(200);
  expect(data(await request("GET", postPath + "/comments", owner.token))).toEqual({ items: [] });
  expect((await request("PATCH", base + "/reports/" + reportId, owner.token, { status: "resolved" })).status).toBe(200);
  expect((await request("DELETE", authoredPath, member.token)).status).toBe(200);
  expect((await request("PUT", authoredPath + "/like", member.token)).status).toBe(404);
  expect((await request("PATCH", base + "/membership/" + member.id, owner.token, { action: "ban" })).status).toBe(200);
  expect((await request("GET", base + "/posts?view=wall", member.token)).status).toBe(403);
  expect((await request("POST", postPath + "/comments", member.token, { text: "Denied" })).status).toBe(403);
  expect((await request("PUT", postPath + "/like", member.token)).status).toBe(403);
  await Community.updateOne({ _id: community.id }, { $set: { status: "suspended" } });
  expect((await request("GET", base + "/posts?view=wall", owner.token)).status).toBe(404);
  expect((await request("GET", postPath + "/comments", owner.token)).status).toBe(404);
  expect((await request("PUT", postPath + "/like", owner.token)).status).toBe(404);
});

it("serializes pins, keeps them separate from page items, and hides moderated pins", async () => {
  const owner = await newUser();
  const platform = await newUser("admin");
  const member = await newUser();
  const { id } = await createCommunity(owner, "open");
  await approveCommunity(platform, id);
  const base = `/communities/${id}`;
  await request("POST", base + "/membership", member.token);
  const ids = [];
  for (let i = 0; i < 6; i++) {
    ids.push(data<{ id: string }>(await request("POST", base + "/posts", owner.token, { text: `Post ${i}` })).id);
  }
  const pin = (id: string) => base + "/posts/" + id + "/pin";
  expect((await request("PUT", pin(ids[0]), member.token)).status).toBe(403);
  const results = await Promise.all(ids.slice(0, 4).map(id => request("PUT", pin(id), owner.token)));
  expect(results.map(response => response.status).sort()).toEqual([200, 200, 200, 409]);
  expect(results.find(response => response.status === 409)?.body.code).toBe("PIN_LIMIT_REACHED");
  const path = base + "/posts?view=engagement&limit=2";
  const first = CommunityEngagementPageSchema.parse(data(await request("GET", path, member.token)));
  expect(first.pinned).toHaveLength(3);
  const second = CommunityEngagementPageSchema.parse(data(await request("GET", path + "&cursor=" + first.nextCursor, member.token)));
  expect(second.items).toHaveLength(1);
  expect(new Set([...first.pinned, ...first.items, ...second.items].map(post => post.id)).size).toBe(6);
  const hidden = first.pinned[0].id;
  await request("POST", base + "/moderate-content", owner.token, { targetType: "post", targetId: hidden, status: "hidden" });
  expect((await request("PUT", pin(hidden), owner.token)).status).toBe(404);
  expect((await request("PUT", pin(first.items[0].id), owner.token)).status).toBe(200);
  expect((await request("DELETE", pin(first.pinned[1].id), owner.token)).status).toBe(200);
  const current = CommunityEngagementPageSchema.parse(data(await request("GET", path, owner.token)));
  expect(current.pinned.map(post => post.id)).not.toContain(hidden);
  expect(current.pinned).toHaveLength(2);
});

it("supports private pinnable polls with one replaceable ballot and gated aggregate results", async () => {
  const owner = await newUser();
  const platform = await newUser("admin");
  const member = await newUser();
  const guest = await newUser();
  const { id } = await createCommunity(owner, "open");
  await approveCommunity(platform, id);
  const base = `/communities/${id}`;
  const create = base + "/polls";
  const view = base + "/posts?view=engagement";
  const input = { question: "Which date?", options: ["Monday", "Friday"] };
  await request("POST", base + "/membership", member.token);
  expect((await request("POST", create, member.token, input)).status).toBe(403);
  expect((await request("POST", create, owner.token, { ...input, options: ["Only one"] })).status).toBe(400);
  const created = await request("POST", create, owner.token, input);
  expect(created.status).toBe(201);
  const poll = data<{ id: string }>(created).id;
  const vote = create + "/" + poll + "/vote";
  const close = create + "/" + poll + "/close";
  expect((await request("PUT", base + "/posts/" + poll + "/pin", owner.token)).status).toBe(200);
  expect((await request("GET", view)).status).toBe(401);
  expect((await request("GET", view, guest.token)).status).toBe(403);
  expect((await request("PUT", vote, guest.token, { option: 0 })).status).toBe(403);
  expect((await request("PUT", vote, member.token, { option: 2 })).status).toBe(400);
  expect(CommunityEngagementPageSchema.parse(data(await request("GET", view, member.token))).polls[poll])
    .toEqual({ options: input.options, closed: false });
  expect(data(await request("PUT", vote, member.token, { option: 0 }))).toMatchObject({ myVote: 0, results: [1, 0] });
  expect(data(await request("PUT", vote, member.token, { option: 1 }))).toMatchObject({ myVote: 1, results: [0, 1] });
  expect(await CommunityPollVote.countDocuments({ postId: poll })).toBe(1);
  expect(CommunityEngagementPageSchema.parse(data(await request("GET", view, owner.token))).polls[poll]).not.toHaveProperty("results");
  expect(data(await request("GET", base + "/posts", member.token))).toEqual({ items: [] });
  expect((await request("POST", close, member.token)).status).toBe(403);
  expect(data(await request("POST", close, owner.token))).toEqual({ options: input.options, closed: true, results: [0, 1] });
  expect((await request("PUT", vote, member.token, { option: 0 })).body.code).toBe("POLL_CLOSED");

  const timed = await request("POST", create, owner.token, { ...input, closesAt: new Date(Date.now() + 60_000).toISOString() });
  expect(timed.status).toBe(201);
  const timedId = data<{ id: string }>(timed).id;
  await CommunityPost.updateOne({ _id: timedId }, { $set: { pollClosesAt: new Date(Date.now() - 1) } });
  expect((await request("PUT", create + "/" + timedId + "/vote", member.token, { option: 0 })).body.code).toBe("POLL_CLOSED");
  expect(CommunityEngagementPageSchema.parse(data(await request("GET", view, member.token))).polls[timedId])
    .toMatchObject({ closed: true, results: [0, 0] });
  await request("PATCH", base + "/membership/" + member.id, owner.token, { action: "ban" });
  expect((await request("GET", view, member.token)).status).toBe(403);
});

it("keeps interaction notifications opt-in, groups likes, and rechecks access for the inbox and deep links", async () => {
  const owner = await newUser();
  const platform = await newUser("admin");
  const member = await newUser();
  const second = await newUser();
  const outsider = await newUser();
  const { id } = await createCommunity(owner, "open");
  await approveCommunity(platform, id);
  const base = `/communities/${id}`;
  const inbox = "/communities/v2/interaction-notifications";
  const page = async (user: TestUser, suffix = "") =>
    CommunityInteractionNotificationPageSchema.parse(data(await request("GET", inbox + suffix, user.token)));
  expect((await request("GET", inbox)).status).toBe(401);
  for (const actor of [member, second]) await request("POST", base + "/membership", actor.token);
  const postId = data<{ id: string }>(await request("POST", base + "/posts", owner.token, { text: "Interaction fixture" })).id;
  const post = base + "/posts/" + postId;
  await request("POST", post + "/comments", owner.token, { text: "No self notice" });
  const reply = data<{ id: string }>(await request("POST", post + "/comments", member.token, { text: "Private reply" })).id;
  const like = post + "/like";
  const writes = await Promise.all([member, member, second, owner].map(actor => request("PUT", like, actor.token)));
  expect(writes.every(write => write.status === 200)).toBe(true);
  const first = await page(owner, "?limit=1");
  const next = await page(owner, "?limit=1&cursor=" + encodeURIComponent(first.nextCursor!));
  const rows = [...first.items, ...next.items];
  const grouped = rows.find(row => row.type === "post_likes")!;
  expect(grouped.count).toBe(2);
  expect(rows.map(row => row.type).sort()).toEqual(["post_comment", "post_likes"]);
  expect(first.unreadCount).toBe(2);
  expect((await page(outsider)).items).toEqual([]);
  expect(data(await request("GET", "/communities/notifications", owner.token))).toEqual([]);
  expect((await request("PATCH", "/communities/notifications/" + grouped.id + "/read", owner.token)).status).toBe(404);
  expect((await request("PATCH", inbox + "/" + grouped.id + "/read", outsider.token)).status).toBe(404);
  expect((await request("PATCH", inbox + "/" + grouped.id + "/read", owner.token)).status).toBe(200);
  await request("DELETE", like, member.token);
  await request("PUT", like, member.token);
  expect((await page(owner, "?filter=unread")).items.map(row => row.type)).toEqual(["post_comment"]);
  expect(await CommunityNotification.countDocuments({ userId: owner.id, type: "post_likes", postId })).toBe(1);
  expect((await request("POST", base + "/moderate-content", owner.token, { targetType: "comment", targetId: reply, status: "hidden" })).status).toBe(200);
  expect((await page(owner)).unreadCount).toBe(0);
  expect((await request("GET", base + "/posts?view=engagement&publication=" + postId, outsider.token)).status).toBe(403);
  expect((await request("GET", base + "/posts?view=engagement&publication=" + postId, member.token)).status).toBe(200);
  await request("DELETE", post, owner.token);
  expect((await page(owner)).items).toEqual([]);
  expect((await request("GET", base + "/posts?view=engagement&publication=" + postId, member.token)).status).toBe(404);
});

it("notifies only eligible poll recipients and reconciles concurrent closure reads exactly once", async () => {
  const owner = await newUser();
  const platform = await newUser("admin");
  const member = await newUser();
  const observer = await newUser();
  const { id } = await createCommunity(owner, "open");
  await approveCommunity(platform, id);
  const base = `/communities/${id}`;
  for (const actor of [member, observer]) await request("POST", base + "/membership", actor.token);
  const inbox = "/communities/v2/interaction-notifications";
  const page = async (user: TestUser) => CommunityInteractionNotificationPageSchema.parse(data(await request("GET", inbox, user.token)));
  for (const deadline of [false, true]) {
    const created = await request("POST", base + "/polls", owner.token, { question: "When?", options: ["Monday", "Friday"],
      ...(deadline ? { closesAt: new Date(Date.now() + 60_000).toISOString() } : {}) });
    expect(created.status).toBe(201);
    const pollId = data<{ id: string }>(created).id;
    expect((await page(member)).items.some(row => row.type === "poll_created" && row.postId === pollId)).toBe(true);
    await request("PUT", base + "/polls/" + pollId + "/vote", member.token, { option: 0 });
    if (deadline) await CommunityPost.updateOne({ _id: pollId }, { $set: { pollClosesAt: new Date(Date.now() - 1) } });
    else expect((await request("POST", base + "/polls/" + pollId + "/close", owner.token)).status).toBe(200);
    const pages = await Promise.all([page(member), page(member), page(member)]);
    for (const result of pages) expect(result.items.filter(row => row.type === "poll_closed" && row.postId === pollId)).toHaveLength(1);
    expect(await CommunityNotification.countDocuments({ userId: member.id, type: "poll_closed", postId: pollId })).toBe(1);
    expect((await page(observer)).items.some(row => row.type === "poll_closed")).toBe(false);
  }
  expect((await page(owner)).items).toEqual([]);
  expect((await request("PATCH", inbox + "/read-all", member.token)).status).toBe(200);
  expect((await page(member)).unreadCount).toBe(0);
  expect((await request("DELETE", base + "/membership", member.token)).status).toBe(200);
  expect((await page(member)).items).toEqual([]);
  await Community.updateOne({ _id: id }, { $set: { status: "suspended" } });
  expect((await page(observer)).items).toEqual([]);
});

const lifecycleFixture = async () => {
  const owner = await newUser();
  const platform = await newUser("admin");
  const successor = await newUser();
  const { id } = await createCommunity(owner, "open");
  expect((await approveCommunity(platform, id)).status).toBe(200);
  expect((await request("POST", `/communities/${id}/membership`, successor.token)).status).toBe(200);
  expect((await request("PATCH", `/communities/${id}/membership/${successor.id}`, owner.token, { action: "assign_admin" })).status).toBe(200);
  return { owner, platform, successor, id, path: `/communities/v2/${id}/lifecycle` };
};

describe("F1.3 ownership transfer", () => {
  it("authorizes a named successor, serializes concurrent consent and retains the former Owner as an active Member", async () => {
    const { owner, successor, platform, id, path } = await lifecycleFixture();
    const proposal = await request("POST", path + "/transfers", owner.token, { successorId: successor.id });
    expect(proposal.status).toBe(201);
    const record = data<{ id: string }>(proposal);
    const route = path + "/transfers/" + record.id;
    expect((await request("GET", route, platform.token)).status).toBe(403);
    expect((await request("POST", route + "/consent", owner.token, { decision: "accept", expectedRevision: 0 })).status).toBe(403);
    const accept = () => request("POST", route + "/consent", successor.token, { decision: "accept", expectedRevision: 0 });
    const [first, second] = await Promise.all([accept(), accept()]);
    expect(first.status).toBe(200);
    expect(second).toEqual(first);
    expect(first.body.data).toMatchObject({ status: "completed", revision: 1 });
    const legacy = await request("GET", `/communities/${id}/owner`, successor.token);
    expect(OwnerCommunitySchema.parse(legacy.body.data).ownerId).toBe(successor.id);
    const slug = (await Community.findById(id))?.slug;
    const foundation = await request("GET", `/communities/v2/slug/${slug}`);
    expect(PublicCommunityFoundationResponseSchema.parse(foundation.body).data.id).toBe(id);
    expect(await Community.findById(id).lean()).toMatchObject({ owner: new mongoose.Types.ObjectId(successor.id), memberCount: 2, ownershipRevision: 1 });
    expect(await CommunityMembership.findOne({ communityId: id, userId: owner.id }).lean()).toMatchObject({ status: "active", role: "member" });
    expect(await CommunityMembership.countDocuments({ communityId: id, role: "owner", status: "active" })).toBe(1);
    expect((await request("POST", route + "/consent", successor.token, { decision: "decline", expectedRevision: 0 })).body.code)
      .toBe("COMMUNITY_LIFECYCLE_STALE_REVISION");
  });

  it("revalidates the Admin role and supports explicit decline without changing ownership", async () => {
    const { owner, successor, id, path } = await lifecycleFixture();
    const { id: proposal } = data<{ id: string }>(await request("POST", path + "/transfers", owner.token, { successorId: successor.id }));
    const route = path + "/transfers/" + proposal + "/consent";
    expect((await request("PATCH", `/communities/${id}/membership/${successor.id}`, owner.token, { action: "revoke_admin" })).status).toBe(200);
    expect((await request("POST", route, successor.token, { decision: "accept", expectedRevision: 0 })).status).toBe(403);
    expect((await request("POST", route, successor.token, { decision: "decline", expectedRevision: 0 })).body.data).toMatchObject({ status: "declined" });
    expect(String((await Community.findById(id))?.owner)).toBe(owner.id);
  });
});

const lifecycleEvent = async (fixture: Awaited<ReturnType<typeof lifecycleFixture>>) => {
  const { successor, platform, id } = fixture;
  const event = await request("POST", "/events", successor.token, createEventBody("Collective Event", { type: "community", id }));
  expect(event.status).toBe(201);
  const eventKey = eventId(event);
  expect((await request("PATCH", `/admin/events/${eventKey}/approve`, platform.token)).status).toBe(200);
  return eventKey;
};

describe("EVT-001 shared event management", () => {
  it("lists past events for authorized organizers, preserves legacy listing, and keeps organizer immutable", async () => {
    const fixture = await lifecycleFixture();
    const { owner, successor, id } = fixture;
    const member = await newUser();
    expect((await request("POST", "/communities/" + id + "/membership", member.token)).status).toBe(200);
    expect((await request("GET", "/events/organizers", member.token)).body.data).toEqual([]);
    expect((await request("GET", "/events/organizers", successor.token)).body.data).toEqual([expect.objectContaining({ type: "community", id })]);
    const pastEvent = await lifecycleEvent(fixture);
    await Event.updateOne({ _id: pastEvent }, { $set: { dateStart: new Date("2020-01-01T10:00:00Z") } });
    expect((await request("GET", "/events/me", owner.token)).body.data).toEqual([]);
    const ownerList = await request("GET", "/events/me/manageable", owner.token);
    expect(ownerList.status).toBe(200);
    expect(ownerList.body.data).toEqual([expect.objectContaining({ _id: pastEvent, publicationStatus: "PUBLISHED", organizer: expect.objectContaining({ id, type: "community" }) })]);
    expect((await request("GET", "/events/me/manageable", member.token)).body.data).toEqual([]);
    expect((await request("PATCH", "/events/" + pastEvent, member.token, { title: "Not authorized" })).status).toBe(403);
    expect((await request("DELETE", "/events/" + pastEvent, member.token)).status).toBe(403);
    expect((await request("PATCH", "/events/" + pastEvent, owner.token, { title: "Updated collective event", organizer: { type: "business", id: owner.id } })).status).toBe(200);
    const persisted = await Event.findById(pastEvent).lean();
    expect(persisted?.title).toBe("Updated collective event");
    expect(String(persisted?.organizer?.id)).toBe(id);
    expect(String(persisted?.createdBy)).toBe(successor.id);
    expect((await request("PATCH", "/communities/" + id + "/membership/" + successor.id, owner.token, { action: "revoke_admin" })).status).toBe(200);
    expect((await request("GET", "/events/me/manageable", successor.token)).body.data).toEqual([]);
  });
});


describe("Sprint 02 profile membership", () => {
  it("keeps the existing status envelope and returns live policy and count only on opt-in", async () => {
    const owner = await newUser();
    const platform = await newUser("admin");
    const visitor = await newUser();
    const { id } = await createCommunity(owner, "approval");
    await approveCommunity(platform, id);
    const path = "/communities/" + id + "/membership";
    expect((await request("GET", path + "?view=profile")).status).toBe(401);
    expect((await request("GET", path, visitor.token)).body).toEqual({ success: true, data: { communityId: id, status: "none" } });
    expect((await request("GET", path + "?view=profile", visitor.token)).body)
      .toEqual({ success: true, data: { communityId: id, status: "none" }, membershipPolicy: "approval", memberCount: 1 });
    expect((await request("POST", path, visitor.token)).body.data).toMatchObject({ status: "pending" });
    expect((await request("DELETE", path + "/request", visitor.token)).status).toBe(200);
    await request("POST", path, visitor.token);
    expect((await request("GET", path + "/requests", visitor.token)).status).toBe(403);
    expect((await request("PATCH", path + "/" + visitor.id, owner.token, { action: "approve" })).status).toBe(200);
    expect((await request("GET", path + "?view=profile", visitor.token)).body).toMatchObject({ data: { status: "active" }, memberCount: 2 });
    expect((await request("DELETE", path, visitor.token)).status).toBe(200);
    expect((await request("GET", path + "?view=profile", visitor.token)).body).toMatchObject({ data: { status: "none" }, memberCount: 1 });
  });
});

describe("F1.3 ownerless suspension", () => {
  it("atomically suspends, preserves Event attendance and isolates deduplicated notices from legacy routes", async () => {
    const fixture = await lifecycleFixture();
    const { owner, successor, id } = fixture;
    const event = await lifecycleEvent(fixture);
    const attendee = await newUser();
    const outsider = await newUser();
    const attend = `/events/${event}/attend`;
    expect((await request("POST", attend, attendee.token)).status).toBe(200);
    const before = await Event.findById(event).lean();
    expect((await request("DELETE", "/auth/me", owner.token)).status).toBe(200);
    expect(await Community.findById(id).lean()).toMatchObject({ owner: null, lifecycleState: "ownerless", status: "suspended", memberCount: 1 });
    expect(await CommunityMembership.exists({ communityId: id, userId: owner.id })).toBeNull();
    expect((await Publication.findOne({ entityId: id }))?.status).not.toBe("PUBLISHED");
    expect(await Event.findById(event).lean()).toEqual(before);
    expect(await EventAnalytics.countDocuments({ eventId: event, action: "attend" })).toBe(1);
    expect((await request("POST", attend, outsider.token)).body.code).toBe("ORGANIZER_UNAVAILABLE");
    const feed = "/communities/v2/notifications/suspensions";
    expect((await request("GET", feed, attendee.token)).body.data).toEqual([
      expect.objectContaining({ type: "community_suspended", eventId: event, communityId: id, eventKey: expect.stringMatching(/^community_suspended:v1:[0-9a-f]{64}$/) }),
    ]);
    expect((await request("GET", feed, outsider.token)).body.data).toEqual([]);
    expect((await request("GET", "/communities/notifications", attendee.token)).body.data).toEqual([]);
    expect((await request("GET", "/communities/me", successor.token)).body.data).toEqual([]);
    expect(await CommunityNotification.countDocuments({ communityId: id, type: "community_suspended" })).toBe(1);
  });

  it("rolls back owner deletion, suspension, Publication and notices on a transactional failure", async () => {
    const fixture = await lifecycleFixture();
    const event = await lifecycleEvent(fixture);
    const attendee = await newUser();
    await registerForEvent(event, attendee.id);
    const original = await Publication.findOne({ entityId: fixture.id }).lean();
    const failure = jest.spyOn(EventAnalytics, "deleteMany").mockRejectedValueOnce(new Error("synthetic cleanup failure"));
    try {
      await expect(deleteAccountWithReferences(fixture.owner.id)).rejects.toThrow("synthetic cleanup failure");
    } finally { failure.mockRestore(); }
    expect(await User.exists({ _id: fixture.owner.id })).toBeTruthy();
    expect(await Community.findById(fixture.id).lean()).toMatchObject({ lifecycleState: "owned", status: "active" });
    expect(await Publication.findOne({ entityId: fixture.id }).lean()).toEqual(original);
    expect(await CommunityNotification.countDocuments({ communityId: fixture.id, type: "community_suspended" })).toBe(0);
  });
});

describe("F1.3 ownerless recovery", () => {
  it("keeps applicant, named successor and platform decisions separate and restores only eligible attendance", async () => {
    const fixture = await lifecycleFixture();
    const { owner, successor, platform, id, path } = fixture;
    const event = await lifecycleEvent(fixture);
    const applicant = await newUser();
    const outsider = await newUser();
    await request("POST", `/communities/${id}/membership`, applicant.token);
    await request("PATCH", `/communities/${id}/membership/${applicant.id}`, owner.token, { action: "assign_admin" });
    await deleteAccountWithReferences(owner.id);
    expect((await request("GET", path, successor.token)).body.data).toMatchObject({ lifecycleState: "ownerless", ownerId: null });
    expect((await request("POST", path + "/recoveries", outsider.token, { successorId: successor.id })).status).toBe(403);
    const created = await request("POST", path + "/recoveries", applicant.token, { successorId: successor.id });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ applicantId: applicant.id, successorId: successor.id, consent: "pending" });
    const recoveryId = data<{ id: string }>(created).id;
    const review = `/admin/communities/v2/${id}/lifecycle/recoveries/${recoveryId}/review`;
    const consent = path + "/recoveries/" + recoveryId + "/consent";
    expect((await request("POST", review, applicant.token, { decision: "approve", expectedRevision: 0 })).status).toBe(403);
    expect((await request("POST", consent, applicant.token, { decision: "accept", expectedRevision: 0 })).status).toBe(403);
    const first = await request("POST", review, platform.token, { decision: "approve", expectedRevision: 0 });
    expect(first.body.data).toMatchObject({ assignment: "pending", consent: "pending", platformReview: "approved" });
    expect((await request("POST", `/events/${event}/attend`, outsider.token)).body.code).toBe("ORGANIZER_UNAVAILABLE");
    const completion = await request("POST", consent, successor.token, { decision: "accept", expectedRevision: 1 });
    expect(completion.body.data).toMatchObject({ assignment: "completed", consent: "accepted", platformReview: "approved" });
    expect(await request("POST", review, platform.token, { decision: "approve", expectedRevision: 0 })).toEqual(first);
    expect(await CommunityMembership.countDocuments({ communityId: id, role: "owner", userId: successor.id, status: "active" })).toBe(1);
    expect(await CommunityMembership.countDocuments({ communityId: id, role: "admin", userId: applicant.id, status: "active" })).toBe(1);
    expect((await Publication.findOne({ entityId: id }))?.status).toBe("PUBLISHED");
    expect((await request("POST", `/events/${event}/attend`, outsider.token)).status).toBe(200);
  });

  it("allows exactly one competing assignment and preserves prior platform suspension", async () => {
    const { owner, successor, platform, id, path } = await lifecycleFixture();
    expect((await request("POST", `/admin/communities/${id}/suspend`, platform.token)).status).toBe(200);
    await deleteAccountWithReferences(owner.id);
    const approvals = [];
    for (let i = 0; i < 2; i++) {
      const fixture = await request("POST", path + "/recoveries", successor.token, { successorId: successor.id });
      expect(fixture.status).toBe(201);
      const recoveryId = data<{ id: string }>(fixture).id;
      expect((await request("POST", path + "/recoveries/" + recoveryId + "/consent", successor.token,
        { decision: "accept", expectedRevision: 0 })).status).toBe(200);
      approvals.push(`/admin/communities/v2/${id}/lifecycle/recoveries/${recoveryId}/review`);
    }
    const results = await Promise.all(approvals.map((route) =>
      request("POST", route, platform.token, { decision: "approve", expectedRevision: 1 })));
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await Community.findById(id).lean()).toMatchObject({ status: "suspended", lifecycleState: "owned" });
    expect(await CommunityMembership.countDocuments({ communityId: id, role: "owner", status: "active" })).toBe(1);
    expect((await Publication.findOne({ entityId: id }))?.status).not.toBe("PUBLISHED");
  });
});

describe("F1.3 voluntary closure", () => {
  it("restricts requests and review by role, preserves resources pending, and closes without cancelling Events", async () => {
    const fixture = await lifecycleFixture();
    const { owner, successor, platform, id, path } = fixture;
    const event = await lifecycleEvent(fixture);
    const attendee = await newUser();
    await registerForEvent(event, attendee.id);
    const eventBefore = await Event.findById(event).lean();
    expect((await request("POST", path + "/closures", successor.token, {})).status).toBe(403);
    const createClosure = () => request("POST", path + "/closures", owner.token, {});
    function review(proposal: { body: ApiBody }, actor: TestUser, decision: "approve" | "reject") {
      const requestId = data<{ id: string }>(proposal).id;
      return request("POST", `/admin/communities/v2/${id}/lifecycle/closures/${requestId}/review`,
        actor.token, { decision, expectedRevision: 0 });
    }
    expect((await request("GET", path + "/closures", successor.token)).status).toBe(403);
    expect((await request("GET", path + "/closures", owner.token)).body.data).toBeNull();
    const [first, duplicate] = await Promise.all([createClosure(), createClosure()]);
    expect(duplicate.body.data).toEqual(first.body.data);
    expect((await request("GET", path + "/closures", owner.token)).body.data).toEqual(first.body.data);
    expect(first.body.data).toMatchObject({ status: "pending" });
    expect((await review(first, owner, "approve")).status).toBe(403);
    expect((await review(first, platform, "reject")).body.data).toMatchObject({ status: "rejected" });
    expect((await request("GET", path + "/closures", owner.token)).body.data).toMatchObject({ status: "rejected" });
    expect((await Publication.findOne({ entityId: id }))?.status).toBe("PUBLISHED");
    const second = await createClosure();
    const accepted = await review(second, platform, "approve");
    expect(accepted.body.data).toMatchObject({ status: "approved" });
    expect(await review(second, platform, "approve")).toEqual(accepted);
    expect((await request("GET", path, owner.token)).body.data).toMatchObject({ lifecycleState: "closed" });
    expect((await request("GET", "/communities/me", owner.token)).body.data).toEqual([]);
    expect((await request("POST", `/communities/${id}/posts`, owner.token, { text: "Closed" })).status).toBe(404);
    expect((await request("DELETE", `/events/${event}`, successor.token)).status).toBe(403);
    expect((await request("POST", `/admin/communities/${id}/restore`, platform.token)).status).toBe(409);
    expect((await Publication.findOne({ entityId: id }))?.status).not.toBe("PUBLISHED");
    expect(await Event.findById(event).lean()).toEqual(eventBefore);
    expect(await EventAnalytics.countDocuments({ eventId: event, action: "attend" })).toBe(1);
    expect(await CommunityNotification.countDocuments({ communityId: id, type: "community_suspended" })).toBe(0);
    await deleteAccountWithReferences(owner.id);
    expect(await Community.findById(id).lean()).toMatchObject({ lifecycleState: "closed", owner: null });
    expect(await Event.findById(event).lean()).toEqual(eventBefore);
  });
});

describe("Community V1 HTTP and MongoDB replica-set E2E", () => {
  it("allows a FREE owner to create one Community and rejects a second without changing the existing record", async () => {
    const owner = await newUser();
    const existing = await createCommunity(owner, "open");
    const before = await Community.findById(existing.id).lean();
    const second = await request("POST", "/communities", owner.token, communityPayload("Second FREE Community"));

    expect(second.status).toBe(409);
    expect(second.body.code).toBe("RESOURCE_LIMIT_REACHED");
    expect(second.body.details).toEqual({ resourceType: "community", limit: 1 });
    expect(await Community.countDocuments({ owner: owner.id })).toBe(1);
    expect(await CommunityMembership.countDocuments({ communityId: existing.id, userId: owner.id, role: "owner", status: "active" })).toBe(1);
    expect(await Community.findById(existing.id).lean()).toEqual(before);
  });

  it("serializes concurrent Community creation requests so a FREE owner gets only one", async () => {
    const owner = await newUser();
    const responses = await Promise.all([
      request("POST", "/communities", owner.token, communityPayload("Concurrent Community A")),
      request("POST", "/communities", owner.token, communityPayload("Concurrent Community B")),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    expect(responses.find((response) => response.status === 409)?.body.code).toBe("RESOURCE_LIMIT_REACHED");
    expect(await Community.countDocuments({ owner: owner.id })).toBe(1);
    expect(await CommunityMembership.countDocuments({ userId: owner.id, role: "owner", status: "active" })).toBe(1);
  });

  it("rolls back the quota reservation if owner membership persistence fails", async () => {
    const owner = await newUser();
    const createMembership = jest.spyOn(CommunityMembership, "create").mockRejectedValueOnce(new Error("synthetic membership persistence failure"));
    let response: Awaited<ReturnType<typeof request>>;
    try {
      response = await request("POST", "/communities", owner.token, communityPayload("Rollback Community"));
    } finally {
      createMembership.mockRestore();
    }

    expect(response!.status).toBe(500);
    expect(await Community.countDocuments({ owner: owner.id })).toBe(0);
    expect(await CommunityMembership.countDocuments({ userId: owner.id })).toBe(0);
    const user = await User.findById(owner.id).select("+resourceQuotaLockVersion");
    expect(user?.resourceQuotaLockVersion).toBe(0);

    const retry = await createCommunity(owner, "open");
    expect(retry.id).toBeTruthy();
    expect(await Community.countDocuments({ owner: owner.id })).toBe(1);
    expect((await User.findById(owner.id).select("+resourceQuotaLockVersion"))?.resourceQuotaLockVersion).toBe(1);
  });

  it("keeps Community quota independent of existing Business and Freelancer records", async () => {
    const owner = await newUser();
    const ownerObjectId = new mongoose.Types.ObjectId(owner.id);
    await Business.create({
      name: "Existing quota Business",
      slug: `existing-business-${new mongoose.Types.ObjectId().toString()}`,
      category: "food",
      owner: ownerObjectId,
      images: { profile: "https://example.test/business.png", gallery: [] },
      location: { cityId: "berlin" },
    });
    await Freelancer.create({
      ownerId: ownerObjectId,
      slug: `existing-freelancer-${new mongoose.Types.ObjectId().toString()}`,
      displayName: "Existing Freelancer",
      headline: "Professional services",
      description: "Isolated cross-resource quota fixture",
      category: "consulting",
      services: ["Consulting"],
      cityId: "berlin",
      country: "Germany",
      serviceModes: ["online"],
      images: { profile: "https://example.test/freelancer.png" },
    });

    const created = await createCommunity(owner, "open");

    expect(await Business.countDocuments({ owner: ownerObjectId })).toBe(1);
    expect(await Freelancer.countDocuments({ ownerId: ownerObjectId })).toBe(1);
    expect(await Community.countDocuments({ owner: ownerObjectId })).toBe(1);
    expect(await Community.findById(created.id)).toBeTruthy();
  });

  it("persists a new Community, gates publication on Admin approval, and supports open membership and forum access", async () => {
    const owner = await newUser();
    const member = await newUser();
    const outsider = await newUser();
    const admin = await newUser("admin");
    const community = await createCommunity(owner, "open");

    expect(community.moderationStatus).toBe("pending");
    expect(await Community.countDocuments({ _id: community.id, owner: owner.id })).toBe(1);
    expect(await CommunityMembership.countDocuments({ communityId: community.id, userId: owner.id, role: "owner", status: "active" })).toBe(1);
    const hidden = await request("GET", "/communities/discover");
    expect((data<{ items: Array<{ id: string }> }>(hidden)).items.some((item) => item.id === community.id)).toBe(false);

    const nonAdminApproval = await approveCommunity(owner, community.id);
    expect(nonAdminApproval.status).toBe(403);
    const approval = await approveCommunity(admin, community.id);
    expect(approval.status).toBe(200);
    expect(await Community.findById(community.id).then((value) => value?.moderation.status)).toBe("APPROVED");
    expect(await Publication.countDocuments({ entityId: community.id, status: "PUBLISHED" })).toBe(1);
    const visible = await request("GET", "/communities/discover");
    expect((data<{ items: Array<{ id: string }> }>(visible)).items.some((item) => item.id === community.id)).toBe(true);

    expect((await request("GET", `/communities/${community.id}/posts`, outsider.token)).status).toBe(403);
    const join = await request("POST", `/communities/${community.id}/membership`, member.token);
    expect(join.status).toBe(200);
    expect(data<{ status: string }>(join).status).toBe("active");
    expect(await CommunityMembership.countDocuments({ communityId: community.id, userId: member.id, status: "active" })).toBe(1);
    expect((await Community.findById(community.id))?.memberCount).toBe(2);

    const post = await request("POST", `/communities/${community.id}/posts`, member.token, { text: "Open membership post" });
    expect(post.status).toBe(201);
    const postId = data<{ id: string }>(post).id;
    expect(await CommunityPost.countDocuments({ _id: postId, communityId: community.id, authorId: member.id })).toBe(1);
    const comment = await request("POST", `/communities/${community.id}/posts/${postId}/comments`, owner.token, { text: "Owner comment" });
    expect(comment.status).toBe(201);
    expect(await CommunityComment.countDocuments({ postId, authorId: owner.id })).toBe(1);
    const comments = await request("GET", `/communities/${community.id}/posts/${postId}/comments`, member.token);
    expect((data<{ items: Array<{ id: string }> }>(comments)).items).toHaveLength(1);
  });

  it("enforces approval membership, Owner/Admin/Member forum permissions, private isolation, and notification deduplication", async () => {
    const owner = await newUser();
    const admin = await newUser("admin");
    const communityAdmin = await newUser();
    const member = await newUser();
    const outsider = await newUser();
    const community = await createCommunity(owner, "approval");
    expect((await approveCommunity(admin, community.id)).status).toBe(200);

    const pending = await request("POST", `/communities/${community.id}/membership`, member.token);
    expect(data<{ status: string }>(pending).status).toBe("pending");
    expect((await request("GET", `/communities/${community.id}/posts`, member.token)).status).toBe(403);
    expect((await request("GET", `/communities/${community.id}/posts`, outsider.token)).status).toBe(403);
    expect((await Community.findById(community.id))?.memberCount).toBe(1);

    const approved = await request("PATCH", `/communities/${community.id}/membership/${member.id}`, owner.token, { action: "approve" });
    expect(approved.status).toBe(200);
    expect(data<{ status: string }>(approved).status).toBe("active");
    expect(await CommunityNotification.countDocuments({ userId: member.id, type: "membership_approved" })).toBe(1);
    expect((await Community.findById(community.id))?.memberCount).toBe(2);
    const duplicateApproval = await request("PATCH", `/communities/${community.id}/membership/${member.id}`, owner.token, { action: "approve" });
    expect(duplicateApproval.status).toBe(409);
    expect(await CommunityNotification.countDocuments({ userId: member.id, type: "membership_approved" })).toBe(1);

    const adminJoin = await request("POST", `/communities/${community.id}/membership`, communityAdmin.token);
    expect(data<{ status: string }>(adminJoin).status).toBe("pending");
    expect((await request("PATCH", `/communities/${community.id}/membership/${communityAdmin.id}`, owner.token, { action: "approve" })).status).toBe(200);
    expect((await request("PATCH", `/communities/${community.id}/membership/${communityAdmin.id}`, owner.token, { action: "assign_admin" })).status).toBe(200);

    const announcement = await request("POST", `/communities/${community.id}/posts`, communityAdmin.token, { type: "announcement", text: "Admin announcement" });
    expect(announcement.status).toBe(201);
    expect(await CommunityNotification.countDocuments({ communityId: community.id, type: "announcement", userId: member.id })).toBe(1);
    expect((await request("POST", `/communities/${community.id}/posts`, member.token, { type: "announcement", text: "Unauthorized announcement" })).status).toBe(403);
    expect((await request("PATCH", `/communities/${community.id}/membership/${member.id}`, communityAdmin.token, { action: "assign_admin" })).status).toBe(403);

    const memberPost = await request("POST", `/communities/${community.id}/posts`, member.token, { text: "Member post" });
    expect(memberPost.status).toBe(201);
    const postId = data<{ id: string }>(memberPost).id;
    const comment = await request("POST", `/communities/${community.id}/posts/${postId}/comments`, member.token, { text: "Member comment" });
    expect(comment.status).toBe(201);
    expect(await CommunityComment.countDocuments({ postId, authorId: member.id })).toBe(1);
    expect((await request("GET", `/communities/${community.id}/posts`, outsider.token)).status).toBe(403);
  });

  it("authorizes Community Owner/Admin and Business Event organizers, publishes approved Events, rejects others, and deduplicates notifications", async () => {
    const platformAdmin = await newUser("admin");
    const owner = await newUser();
    const communityAdmin = await newUser();
    const member = await newUser();
    const businessOwner = await newUser();
    const pendingOwner = await newUser();
    const community = await createCommunity(owner, "open");
    const pendingCommunity = await createCommunity(pendingOwner, "open");

    expect((await request("POST", "/events", pendingOwner.token, createEventBody("Pending organizer", { type: "community", id: pendingCommunity.id }))).status).toBe(403);
    expect((await approveCommunity(platformAdmin, community.id)).status).toBe(200);
    expect((await request("POST", `/communities/${community.id}/membership`, communityAdmin.token)).status).toBe(200);
    expect((await request("PATCH", `/communities/${community.id}/membership/${communityAdmin.id}`, owner.token, { action: "assign_admin" })).status).toBe(200);
    expect((await request("POST", `/communities/${community.id}/membership`, member.token)).status).toBe(200);

    expect((await request("POST", "/events", member.token, createEventBody("Member forbidden", { type: "community", id: community.id }))).status).toBe(403);
    expect((await request("POST", "/events", owner.token, createEventBody("No organizer"))).status).toBe(400);
    expect((await request("POST", "/events", owner.token, createEventBody("Freelancer organizer forbidden", { type: "freelancer", id: owner.id } as never))).status).toBe(400);
    expect((await request("POST", "/events", owner.token, createEventBody("Official community forbidden", { type: "community", id: community.id }, undefined, "official"))).status).toBe(400);

    const ownerEvent = await request("POST", "/events", owner.token, createEventBody("Owner Community Event", { type: "community", id: community.id }));
    const adminEvent = await request("POST", "/events", communityAdmin.token, createEventBody("Admin Community Event", { type: "community", id: community.id }));
    expect(ownerEvent.status).toBe(201);
    expect(adminEvent.status).toBe(201);
    const ownerEventId = eventId(ownerEvent);
    const adminEventId = eventId(adminEvent);

    const pendingEventList = await request("GET", "/events");
    expect((data<Array<{ id: string; _id?: string }>>(pendingEventList)).some((event) => (event.id ?? event._id) === ownerEventId)).toBe(false);
    expect((await request("PATCH", `/admin/events/${ownerEventId}/approve`, platformAdmin.token)).status).toBe(200);
    expect((await request("PATCH", `/admin/events/${adminEventId}/approve`, platformAdmin.token)).status).toBe(200);
    expect((await Event.findById(ownerEventId))?.moderation.reviewedBy?.toString()).toBe(platformAdmin.id);
    expect((await request("PATCH", `/admin/events/${ownerEventId}/approve`, platformAdmin.token)).status).toBe(409);

    let published = await request("GET", "/events");
    let publishedItems = data<Array<{ id?: string; _id?: string; title: string }>>(published);
    expect(publishedItems.some((event) => (event.id ?? event._id) === ownerEventId)).toBe(true);
    expect(publishedItems.some((event) => (event.id ?? event._id) === adminEventId)).toBe(true);
    for (const userId of [owner.id, communityAdmin.id, member.id]) {
      expect(await CommunityNotification.countDocuments({ userId, communityId: community.id, type: "event_published", eventKey: `event-published:${ownerEventId}` })).toBe(1);
    }
    await notifyCommunityEventPublished(community.id, ownerEventId);
    await notifyCommunityEventPublished(community.id, ownerEventId);
    expect(await CommunityNotification.countDocuments({ communityId: community.id, type: "event_published", eventKey: `event-published:${ownerEventId}` })).toBe(3);

    const business = await Business.create({
      name: "E2E Business Organizer",
      slug: `e2e-business-${new mongoose.Types.ObjectId().toString()}`,
      category: "food",
      owner: new mongoose.Types.ObjectId(businessOwner.id),
      images: { profile: "https://example.test/business.png", gallery: [] },
      location: { cityId: "berlin" },
      status: "active",
      moderation: { status: "APPROVED", reviewedBy: new mongoose.Types.ObjectId(platformAdmin.id), reviewedAt: new Date() },
    });
    const businessEvent = await request("POST", "/events", businessOwner.token, createEventBody("Legacy Business Event", undefined, String(business._id), "official"));
    expect(businessEvent.status).toBe(201);
    const businessEventId = eventId(businessEvent);
    expect((await request("PATCH", `/admin/events/${businessEventId}/approve`, platformAdmin.token)).status).toBe(200);
    published = await request("GET", "/events");
    publishedItems = data<Array<{ id?: string; _id?: string; title: string }>>(published);
    expect(publishedItems.some((event) => (event.id ?? event._id) === businessEventId)).toBe(true);

    expect((await request("POST", `/admin/communities/${community.id}/suspend`, platformAdmin.token)).status).toBe(200);
    expect((await request("POST", "/events", owner.token, createEventBody("Suspended organizer", { type: "community", id: community.id }))).status).toBe(403);
  });
});

describe("Communities Phase 0 stabilization", () => {
  it("registers an active nonmember once and blocks pending Events and suspended organizers", async () => {
    const owner = await newUser();
    const admin = await newUser("admin");
    const outsider = await newUser();
    const secondOutsider = await newUser();
    const community = await createCommunity(owner, "approval");
    expect((await approveCommunity(admin, community.id)).status).toBe(200);
    const event = await request("POST", "/events", owner.token,
      createEventBody("Participation fixture", { type: "community", id: community.id }));
    expect(event.status).toBe(201);
    const id = eventId(event);
    const path = `/events/${id}/attend`;

    expect((await request("POST", path)).status).toBe(401);
    expect((await request("POST", path, outsider.token)).body.code).toBe("EVENT_UNAVAILABLE");
    expect((await request("PATCH", `/admin/events/${id}/approve`, admin.token)).status).toBe(200);
    const updateEvent = jest.spyOn(Event, "updateOne").mockRejectedValueOnce(new Error("synthetic attendee counter failure"));
    try {
      expect((await request("POST", path, outsider.token)).status).toBe(500);
    } finally {
      updateEvent.mockRestore();
    }
    expect(await EventAnalytics.countDocuments({ eventId: id })).toBe(0);
    expect((await Event.findById(id))?.stats.attendees).toBe(0);
    const responses = await Promise.all([
      request("POST", path, outsider.token),
      request("POST", path, outsider.token),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([200, 200]);
    expect(responses.map(({ body }) => body.message).sort()).toEqual(["Already attending", "Attending confirmed"]);
    expect(await CommunityMembership.exists({ userId: outsider.id, communityId: community.id })).toBeNull();
    expect(await EventAnalytics.countDocuments({ eventId: id, action: "attend" })).toBe(1);
    expect((await Event.findById(id))?.stats.attendees).toBe(1);

    await User.updateOne({ _id: secondOutsider.id }, { $set: { accountStatus: "pending_deletion" } });
    expect((await request("POST", path, secondOutsider.token)).body.code).toBe("ACCOUNT_DELETION_PENDING");
    await User.updateOne({ _id: secondOutsider.id }, { $set: { accountStatus: "active" } });
    expect((await request("POST", `/admin/communities/${community.id}/suspend`, admin.token)).status).toBe(200);
    expect((await request("POST", path, secondOutsider.token)).body.code).toBe("ORGANIZER_UNAVAILABLE");
    expect((await Event.findById(id))?.stats.attendees).toBe(1);
  });

  it("enforces the registration limit across different Event IDs", async () => {
    const user = await newUser();
    for (let i = 0; i < 30; i++) {
      const id = new mongoose.Types.ObjectId();
      expect((await request("POST", `/events/${id}/attend`, user.token)).status).toBe(404);
    }
    const limited = await request("POST", `/events/${new mongoose.Types.ObjectId()}/attend`, user.token);
    expect(limited.status).toBe(429);
    expect(limited.body.code).toBe("RATE_LIMITED");
  });

  it("rolls back moderation and a newly inserted Publication if publishing fails", async () => {
    const owner = await newUser();
    const admin = await newUser("admin");
    const community = await createCommunity(owner, "open");
    const original = await Community.findById(community.id).lean();
    const findPublication = jest.spyOn(Publication, "findById").mockImplementationOnce(() => {
      throw new Error("synthetic Publication lookup failure");
    });
    try {
      expect((await approveCommunity(admin, community.id)).status).toBe(500);
    } finally {
      findPublication.mockRestore();
    }
    expect(await Community.findById(community.id).lean()).toEqual(original);
    expect(await Publication.countDocuments({ entityId: community.id })).toBe(0);
    expect((await approveCommunity(admin, community.id)).status).toBe(200);
  });

  it("rolls back suspension if unpublishing fails", async () => {
    const owner = await newUser();
    const admin = await newUser("admin");
    const community = await createCommunity(owner, "open");
    expect((await approveCommunity(admin, community.id)).status).toBe(200);
    const before = await Publication.findOne({ entityId: community.id }).lean();
    const savePublication = jest.spyOn(Publication.prototype, "save")
      .mockRejectedValueOnce(new Error("synthetic unpublish failure"));
    try {
      expect((await request("POST", `/admin/communities/${community.id}/suspend`, admin.token)).status).toBe(500);
    } finally {
      savePublication.mockRestore();
    }
    expect((await Community.findById(community.id))?.status).toBe("active");
    expect(await Publication.findOne({ entityId: community.id }).lean()).toEqual(before);
  });

  it("preserves Event ownership safeguards and removes member content, notifications and Event participation on account deletion", async () => {
    const owner = await newUser();
    const admin = await newUser("admin");
    const member = await newUser();
    const community = await createCommunity(owner, "approval");
    expect((await approveCommunity(admin, community.id)).status).toBe(200);

    expect((await request("POST", `/communities/${community.id}/membership`, member.token)).status).toBe(200);
    expect((await request("PATCH", `/communities/${community.id}/membership/${member.id}`, owner.token, { action: "approve" })).status).toBe(200);
    const post = await request("POST", `/communities/${community.id}/posts`, member.token, { text: "Member post before deletion" });
    expect(post.status).toBe(201);
    const postId = data<{ id: string }>(post).id;
    const comment = await request("POST", `/communities/${community.id}/posts/${postId}/comments`, member.token, { text: "Member comment" });
    expect(comment.status).toBe(201);

    const reply = await request("POST", `/communities/${community.id}/posts/${postId}/comments`, owner.token, { text: "Other member reply" });
    expect(reply.status).toBe(201);

    const event = await request("POST", "/events", owner.token,
      createEventBody("Account deletion fixture", { type: "community", id: community.id }));
    expect(event.status).toBe(201);
    const id = eventId(event);
    expect((await request("PATCH", `/admin/events/${id}/approve`, admin.token)).status).toBe(200);
    expect((await request("POST", `/events/${id}/attend`, member.token)).status).toBe(200);

    const refusal = await request("DELETE", "/auth/me", owner.token);
    expect(refusal.status).toBe(409);
    expect(refusal.body.code).toBe("ACCOUNT_HAS_OWNED_RESOURCES");
    expect(await User.exists({ _id: owner.id })).toBeTruthy();
    expect(String((await Community.findById(community.id))?.owner)).toBe(owner.id);

    const deleteAnalytics = jest.spyOn(EventAnalytics, "deleteMany")
      .mockRejectedValueOnce(new Error("synthetic cleanup failure"));
    try {
      expect((await request("DELETE", "/auth/me", member.token)).status).toBe(500);
    } finally {
      deleteAnalytics.mockRestore();
    }
    expect(await User.exists({ _id: member.id })).toBeTruthy();
    expect(await CommunityPost.exists({ _id: postId })).toBeTruthy();
    expect((await Community.findById(community.id))?.memberCount).toBe(2);

    expect((await request("DELETE", "/auth/me", member.token)).body.success).toBe(true);
    expect(await User.exists({ _id: member.id })).toBeNull();
    expect(await CommunityMembership.exists({ userId: member.id })).toBeNull();
    expect(await CommunityPost.exists({ authorId: member.id })).toBeNull();
    expect(await CommunityPost.findById(postId)).toMatchObject({ status: "removed", text: "[deleted]", images: [] });
    expect(await CommunityComment.exists({ postId, authorId: owner.id })).toBeTruthy();
    expect(await CommunityComment.exists({ authorId: member.id })).toBeNull();
    expect(await CommunityNotification.exists({ userId: member.id })).toBeNull();
    expect(await EventAnalytics.exists({ userId: member.id })).toBeNull();
    expect((await Community.findById(community.id))?.memberCount).toBe(1);
    expect((await Event.findById(id))?.stats.attendees).toBe(0);
  });
});

const deferred = () => {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => { release = resolve; });
  return { wait, release };
};

const raceBarrier = () => {
  const arrived = deferred();
  const resume = deferred();
  return {
    arrived: arrived.wait,
    release: resume.release,
    pause: async () => { arrived.release(); await resume.wait; },
  };
};

describe("F1.3 lifecycle interleavings", () => {
  async function secondBackend() {
    const child = fork(join(__dirname, "../../test/community-lifecycle-worker.ts"), [replSet.getUri()], {
      execArgv: ["-r", "ts-node/register/transpile-only"],
      stdio: ["ignore", "ignore", "inherit", "ipc"],
    });
    try {
      const base = await new Promise<string>((resolve, reject) => {
        const deadline = setTimeout(() => reject(new Error("Second Backend startup timed out")), 20_000);
        child.once("message", (value) => {
          clearTimeout(deadline);
          if (typeof value !== "string") reject(new Error("Invalid second Backend address"));
          else resolve(value);
        });
        child.once("exit", (code) => {
          clearTimeout(deadline);
          reject(new Error(`Second Backend exited during startup (${code})`));
        });
        child.once("error", (error) => { clearTimeout(deadline); reject(error); });
      });
      return { base, close: async () => {
        if (!child.connected) return;
        const exited = once(child, "exit");
        child.disconnect();
        const deadline = setTimeout(() => child.kill(), 3_000);
        try { await exited; } finally { clearTimeout(deadline); }
      } };
    } catch (error) {
      child.kill();
      throw error;
    }
  }
  function pauseUserWrite(userId: string, barrier: ReturnType<typeof raceBarrier>) {
    const update = User.updateOne.bind(User);
    let paused = false;
    return jest.spyOn(User, "updateOne").mockImplementation((...args) => {
      const query = update(...args);
      const filter = args[0] as unknown as { _id?: unknown };
      if (!paused && String(filter?._id) === userId) {
        paused = true;
        const exec = query.exec.bind(query);
        query.exec = async () => { await barrier.pause(); return exec(); };
      }
      return query;
    });
  }

  it.each(["deletion", "demotion"])("rejects transfer when Owner-side %s commits before the pending acceptance", async (operation) => {
    const { owner, successor, id, path } = await lifecycleFixture();
    const proposal = await request("POST", path + "/transfers", owner.token, { successorId: successor.id });
    expect(proposal.status).toBe(201);
    const requestId = data<{ id: string }>(proposal).id;
    const peer = operation === "deletion" ? await secondBackend() : undefined;
    const barrier = raceBarrier();
    const spy = pauseUserWrite(owner.id, barrier);
    const accepting = request("POST", path + "/transfers/" + requestId + "/consent", successor.token,
      { decision: "accept", expectedRevision: 0 });
    try {
      await Promise.race([barrier.arrived, accepting.then(() => { throw new Error("Acceptance bypassed Owner lock"); })]);
      if (peer) {
        expect((await request("DELETE", "/auth/me", owner.token, undefined, peer.base)).status).toBe(200);
      } else {
        expect((await request("PATCH", `/communities/${id}/membership/${successor.id}`, owner.token,
          { action: "revoke_admin" })).status).toBe(200);
      }
    } finally {
      barrier.release();
      spy.mockRestore();
      await peer?.close();
    }
    const result = await accepting;
    expect(result.status).toBe(operation === "deletion" ? 404 : 403);
    expect(await CommunityMembership.exists({ communityId: id, userId: successor.id, role: "owner" })).toBeNull();
    if (operation === "deletion") {
      expect(await Community.findById(id).lean()).toMatchObject({ lifecycleState: "ownerless", owner: null });
      expect(await CommunityLifecycleRequest.exists({ ownerId: owner.id })).toBeNull();
    } else {
      expect(String((await Community.findById(id))?.owner)).toBe(owner.id);
    }
  });

  it("rejects approval of a closure requested before a racing transfer changes the Owner", async () => {
    const { owner, successor, platform, id, path } = await lifecycleFixture();
    const closure = await request("POST", path + "/closures", owner.token, {});
    const transfer = await request("POST", path + "/transfers", owner.token, { successorId: successor.id });
    expect(closure.status).toBe(201);
    expect(transfer.status).toBe(201);
    const closureId = data<{ id: string }>(closure).id;
    const transferId = data<{ id: string }>(transfer).id;
    const barrier = raceBarrier();
    const spy = pauseUserWrite(owner.id, barrier);
    const review = request("POST", `/admin/communities/v2/${id}/lifecycle/closures/${closureId}/review`,
      platform.token, { decision: "approve", expectedRevision: 0 });
    try {
      await Promise.race([barrier.arrived, review.then(() => { throw new Error("Closure bypassed Owner lock"); })]);
      const accepted = await request("POST", path + "/transfers/" + transferId + "/consent", successor.token,
        { decision: "accept", expectedRevision: 0 });
      expect(accepted.status).toBe(200);
    } finally { barrier.release(); spy.mockRestore(); }
    expect((await review).body.code).toBe("COMMUNITY_LIFECYCLE_CONFLICT");
    expect(await Community.findById(id).lean()).toMatchObject({
      owner: new mongoose.Types.ObjectId(successor.id), lifecycleState: "owned", status: "active",
    });
    expect((await Publication.findOne({ entityId: id }))?.status).toBe("PUBLISHED");
  });

  it("rejects registration after a racing ownerless transition commits", async () => {
    const fixture = await lifecycleFixture();
    const event = await lifecycleEvent(fixture);
    const attendee = await newUser();
    const barrier = raceBarrier();
    const update = Community.updateOne.bind(Community);
    let paused = false;
    const spy = jest.spyOn(Community, "updateOne").mockImplementation((...args) => {
      const query = update(...args);
      const filter = args[0] as unknown as { _id?: unknown; owner?: unknown };
      if (!paused && String(filter?._id) === fixture.id && filter?.owner) {
        paused = true;
        const exec = query.exec.bind(query);
        query.exec = async () => { await barrier.pause(); return exec(); };
      }
      return query;
    });
    const registration = registerForEvent(event, attendee.id);
    const settled = registration.then(() => "confirmed", (error: { code?: string }) => error.code);
    try {
      await Promise.race([barrier.arrived, settled.then(() => { throw new Error("Attendance bypassed organizer lock"); })]);
      await deleteAccountWithReferences(fixture.owner.id);
    } finally { barrier.release(); spy.mockRestore(); }
    expect(await settled).toBe("ORGANIZER_UNAVAILABLE");
    expect(await EventAnalytics.countDocuments({ eventId: event })).toBe(0);
    expect(await CommunityNotification.countDocuments({ eventId: event, type: "community_suspended" })).toBe(0);
  });

  it("retries suspension after registration commits and delivers one notice for the committed transition", async () => {
    const fixture = await lifecycleFixture();
    const event = await lifecycleEvent(fixture);
    const attendee = await newUser();
    const barrier = raceBarrier();
    const save = Community.prototype.save;
    let paused = false;
    const spy = jest.spyOn(Community.prototype, "save").mockImplementation(async function (this: InstanceType<typeof Community>, ...args) {
      if (!paused && String(this._id) === fixture.id && this.lifecycleState === "ownerless") {
        paused = true;
        await barrier.pause();
      }
      return save.apply(this, args);
    });
    const deletion = deleteAccountWithReferences(fixture.owner.id);
    try {
      await Promise.race([barrier.arrived, deletion.then(() => { throw new Error("Deletion bypassed organizer write"); })]);
      await expect(registerForEvent(event, attendee.id)).resolves.toEqual({ already: false });
      expect(await CommunityNotification.countDocuments({ eventId: event, type: "community_suspended" })).toBe(0);
    } finally { barrier.release(); spy.mockRestore(); }
    await deletion;
    const state = await Community.findById(fixture.id);
    const hash = createHash("sha256").update(JSON.stringify([fixture.id, event, String(state?.suspensionId)])).digest("hex");
    expect(await CommunityNotification.countDocuments({ eventId: event, type: "community_suspended" })).toBe(1);
    expect(await CommunityNotification.findOne({ eventId: event, userId: attendee.id }).lean())
      .toMatchObject({ eventKey: "community_suspended:v1:" + hash });
    expect(await EventAnalytics.countDocuments({ eventId: event, userId: attendee.id, action: "attend" })).toBe(1);
  });

  it("prevents a suspension notice from surviving concurrent recipient deletion", async () => {
    const fixture = await lifecycleFixture();
    const event = await lifecycleEvent(fixture);
    const attendee = await newUser();
    await registerForEvent(event, attendee.id);
    const barrier = raceBarrier();
    const spy = pauseUserWrite(attendee.id, barrier);
    const suspension = deleteAccountWithReferences(fixture.owner.id);
    try {
      await Promise.race([barrier.arrived, suspension.then(() => { throw new Error("Notice bypassed recipient lock"); })]);
      await deleteAccountWithReferences(attendee.id);
    } finally { barrier.release(); spy.mockRestore(); }
    await suspension;
    expect(await CommunityNotification.exists({ userId: attendee.id })).toBeNull();
    expect(await EventAnalytics.countDocuments({ eventId: event, userId: attendee.id })).toBe(0);
  });
});

describe("F1.2 approved membership decisions", () => {
  const setup = async (policy: "open" | "approval") => {
    const owner = await newUser();
    const platform = await newUser("admin");
    const { id } = await createCommunity(owner, policy);
    expect((await approveCommunity(platform, id)).status).toBe(200);
    const path = `/communities/${id}/membership`;
    const join = (user: TestUser) => request("POST", path, user.token);
    const act = (actor: TestUser, target: TestUser, action: string) => request("PATCH", `${path}/${target.id}`, actor.token, { action });
    const setPolicy = (membershipPolicy: "open" | "approval") => request("PATCH", `/communities/${id}`, owner.token, { membershipPolicy });
    const assertCount = async (count: number) => {
      expect(await CommunityMembership.countDocuments({ communityId: id, status: "active" })).toBe(count);
      expect((await Community.findById(id))?.memberCount).toBe(count);
    };
    return { owner, platform, id, join, act, setPolicy, assertCount };
  };

  it("preserves active, pending, rejected and banned rows across both policy changes", async () => {
    const { owner, id, join, act, setPolicy, assertCount } = await setup("open");
    const [active, pending, rejected, banned] = await Promise.all(Array.from({ length: 4 }, () => newUser()));
    expect((await join(active)).body.data).toMatchObject({ status: "active" });
    expect((await join(banned)).body.data).toMatchObject({ status: "active" });
    expect((await act(owner, banned, "ban")).status).toBe(200);
    expect((await setPolicy("approval")).status).toBe(200);
    expect((await join(active)).body.data).toMatchObject({ status: "active" });
    expect((await join(pending)).body.data).toMatchObject({ status: "pending" });
    expect((await join(rejected)).body.data).toMatchObject({ status: "pending" });
    expect((await act(owner, rejected, "reject")).status).toBe(200);
    const notifications = await CommunityNotification.find({ communityId: id }).lean();
    expect((await setPolicy("open")).status).toBe(200);
    expect((await join(pending)).body.data).toMatchObject({ status: "pending" });
    expect((await join(banned)).body.code).toBe("MEMBERSHIP_BANNED");
    expect((await CommunityMembership.findOne({ communityId: id, userId: rejected.id }))?.status).toBe("rejected");
    expect(await CommunityNotification.find({ communityId: id }).lean()).toEqual(notifications);
    await assertCount(2);
    expect((await join(await newUser())).body.data).toMatchObject({ status: "active" });
    await assertCount(3);
  });

  it.each(["open", "approval"] as const)("unbans without restoring membership or privileges under %s policy", async (policy) => {
    const { owner, id, join, act, setPolicy, assertCount } = await setup("open");
    const target = await newUser();
    const outsider = await newUser();
    await join(target);
    expect((await act(owner, target, "assign_admin")).status).toBe(200);
    expect((await act(owner, target, "ban")).status).toBe(200);
    expect((await act(owner, target, "remove")).status).toBe(409);
    expect((await act(outsider, target, "unban")).status).toBe(403);
    expect((await setPolicy(policy)).status).toBe(200);
    expect((await join(target)).body.code).toBe("MEMBERSHIP_BANNED");
    const unban = await act(owner, target, "unban");
    expect(unban.body.data).toMatchObject({ status: "rejected", role: "member" });
    expect(unban.body.data).not.toHaveProperty("joinedAt");
    await assertCount(1);
    expect((await request("POST", `/communities/${id}/posts`, target.token, { text: "Denied before rejoining" })).status).toBe(403);
    expect((await join(target)).body.data).toMatchObject({ status: policy === "open" ? "active" : "pending" });
    await assertCount(policy === "open" ? 2 : 1);
  });

  it("allows only the active Owner to manage eligible Admin roles", async () => {
    const { owner, platform, id, join, act, setPolicy, assertCount } = await setup("open");
    const [admin, peerAdmin, member, outsider, pending, rejected, banned] = await Promise.all(Array.from({ length: 7 }, () => newUser()));
    await join(admin);
    await join(member);
    await join(peerAdmin);
    await join(banned);
    expect((await act(owner, admin, "assign_admin")).status).toBe(200);
    expect((await act(owner, peerAdmin, "assign_admin")).status).toBe(200);
    expect((await act(owner, banned, "ban")).status).toBe(200);
    expect((await setPolicy("approval")).status).toBe(200);
    await join(pending);
    await join(rejected);
    expect((await act(owner, rejected, "reject")).status).toBe(200);
    for (const actor of [admin, member, outsider, platform]) {
      expect((await act(actor, pending, "assign_admin")).status).toBe(403);
    }
    expect((await act(admin, member, "assign_admin")).status).toBe(403);
    expect((await act(admin, admin, "revoke_admin")).status).toBe(403);
    expect((await act(admin, peerAdmin, "revoke_admin")).status).toBe(403);
    expect((await act(admin, peerAdmin, "remove")).status).toBe(403);
    expect((await act(admin, peerAdmin, "ban")).status).toBe(403);
    expect((await act(admin, owner, "revoke_admin")).status).toBe(409);
    for (const target of [pending, rejected, banned]) {
      expect((await act(owner, target, "assign_admin")).status).toBe(409);
    }
    await User.updateOne({ _id: member.id }, { $set: { accountStatus: "pending_deletion" } });
    expect((await act(owner, member, "assign_admin")).body.code).toBe("ACCOUNT_INACTIVE");
    await User.updateOne({ _id: owner.id }, { $set: { accountStatus: "pending_deletion" } });
    await expect(applyMembershipAction(id, owner.id, admin.id, "revoke_admin")).rejects.toMatchObject({ code: "ACCOUNT_INACTIVE" });
    await User.updateOne({ _id: owner.id }, { $set: { accountStatus: "active" } });
    expect((await act(owner, admin, "revoke_admin")).body.data).toMatchObject({ status: "active", role: "member" });
    await assertCount(4);
  });

  const pauseMembershipWrite = (id: string, guard: ReturnType<typeof raceBarrier>) => {
    const update = Community.updateOne.bind(Community);
    let paused = false;
    return jest.spyOn(Community, "updateOne").mockImplementation((...args) => {
      const query = update(...args);
      const exec = query.exec.bind(query);
      query.exec = async () => {
        if (!paused && String(query.getFilter()._id) === id && query.getFilter().membershipPolicy) {
          paused = true;
          await guard.pause();
        }
        return exec();
      };
      return query;
    });
  };

  it("retries admission with the policy that commits during the join", async () => {
    const { id, join, setPolicy, assertCount } = await setup("open");
    const user = await newUser();
    const guard = raceBarrier();
    const spy = pauseMembershipWrite(id, guard);
    const joining = join(user);
    try {
      await guard.arrived;
      expect((await setPolicy("approval")).status).toBe(200);
    } finally {
      guard.release();
      spy.mockRestore();
    }
    expect((await joining).body.data).toMatchObject({ status: "pending" });
    expect(await CommunityNotification.countDocuments({ communityId: id, userId: user.id })).toBe(0);
    await assertCount(1);
  });

  it("keeps a ban through concurrent rejoining and permits the next join after explicit unban", async () => {
    const { owner, id, join, act, assertCount } = await setup("open");
    const user = await newUser();
    await join(user);
    const guard = raceBarrier();
    const spy = pauseMembershipWrite(id, guard);
    const joining = join(user);
    try {
      await guard.arrived;
      expect((await act(owner, user, "ban")).status).toBe(200);
    } finally {
      guard.release();
      spy.mockRestore();
    }
    expect((await joining).body.code).toBe("MEMBERSHIP_BANNED");
    await assertCount(1);
    expect((await act(owner, user, "unban")).status).toBe(200);
    expect((await join(user)).body.data).toMatchObject({ status: "active", role: "member" });
    await assertCount(2);
  });

  it("uses the current policy when unban commits before a racing join", async () => {
    const { owner, id, join, act, setPolicy, assertCount } = await setup("open");
    const user = await newUser();
    await join(user);
    await act(owner, user, "ban");
    await setPolicy("approval");
    const guard = raceBarrier();
    const spy = pauseMembershipWrite(id, guard);
    const joining = join(user);
    try {
      await guard.arrived;
      expect((await act(owner, user, "unban")).body.data).toMatchObject({ status: "rejected" });
    } finally {
      guard.release();
      spy.mockRestore();
    }
    expect((await joining).body.data).toMatchObject({ status: "pending" });
    await assertCount(1);
  });

  it("rejects a racing approval after the Owner revokes the acting Admin", async () => {
    const { owner, id, join, act, setPolicy, assertCount } = await setup("open");
    const admin = await newUser();
    const target = await newUser();
    await join(admin);
    await act(owner, admin, "assign_admin");
    await setPolicy("approval");
    await join(target);
    const guard = raceBarrier();
    const spy = pauseMembershipWrite(id, guard);
    const approving = act(admin, target, "approve");
    try {
      await guard.arrived;
      expect((await act(owner, admin, "revoke_admin")).status).toBe(200);
    } finally {
      guard.release();
      spy.mockRestore();
    }
    expect((await approving).status).toBe(403);
    expect((await join(target)).body.data).toMatchObject({ status: "pending" });
    expect(await CommunityNotification.countDocuments({ communityId: id, userId: target.id })).toBe(0);
    await assertCount(2);
  });

  it("commits one approval and one notification for competing decisions", async () => {
    const { owner, id, join, act, assertCount } = await setup("approval");
    const user = await newUser();
    await join(user);
    const guard = raceBarrier();
    const spy = pauseMembershipWrite(id, guard);
    const approving = act(owner, user, "approve");
    try {
      await guard.arrived;
      expect((await act(owner, user, "approve")).status).toBe(200);
    } finally {
      guard.release();
      spy.mockRestore();
    }
    expect((await approving).status).toBe(409);
    expect(await CommunityNotification.countDocuments({ communityId: id, userId: user.id, type: "membership_approved" })).toBe(1);
    await assertCount(2);
  });

  it("rolls back approval when its notification cannot be persisted", async () => {
    const { owner, id, join, assertCount } = await setup("approval");
    const user = await newUser();
    await join(user);
    const notify = CommunityNotification.updateOne.bind(CommunityNotification);
    const spy = jest.spyOn(CommunityNotification, "updateOne").mockImplementation((...args) => {
      const query = notify(...args);
      query.exec = async () => { throw new Error("Synthetic notification persistence failure"); };
      return query;
    });
    try {
      await expect(applyMembershipAction(id, owner.id, user.id, "approve")).rejects.toThrow("Synthetic notification persistence failure");
    } finally {
      spy.mockRestore();
    }
    const membership = await CommunityMembership.findOne({ communityId: id, userId: user.id });
    expect(membership?.status).toBe("pending");
    expect(membership?.reviewedBy).toBeUndefined();
    expect(await CommunityNotification.countDocuments({ communityId: id, userId: user.id })).toBe(0);
    await assertCount(1);
  });

  it.each(["suspend", "remove", "delete account"] as const)("rejects promotion when %s commits first", async (action) => {
    const { owner, platform, id, join, act, assertCount } = await setup("open");
    const target = await newUser();
    await join(target);
    const guard = raceBarrier();
    const spy = pauseMembershipWrite(id, guard);
    const promoting = act(owner, target, "assign_admin");
    try {
      await guard.arrived;
      if (action === "suspend") await moderateCommunity(id, "suspend", platform.id);
      if (action === "remove") expect((await act(owner, target, "remove")).status).toBe(200);
      if (action === "delete account") await deleteAccountWithReferences(target.id);
    } finally {
      guard.release();
      spy.mockRestore();
    }
    expect((await promoting).status).toBe(404);
    expect(await CommunityMembership.countDocuments({ communityId: id, role: "admin" })).toBe(0);
    await assertCount(action === "suspend" ? 2 : 1);
  });
});

describe("Phase 0.2 commit ordering", () => {
  it("skips a fan-out recipient whose account is deleted after recipient selection", async () => {
    const owner = await newUser();
    const member = await newUser();
    const community = await createCommunity(owner, "open");
    await CommunityMembership.create({ communityId: community.id, userId: member.id, status: "active", role: "member" });
    const guard = raceBarrier();
    const update = User.updateOne.bind(User);
    const spy = jest.spyOn(User, "updateOne").mockImplementation((...args) => {
      const query = update(...args);
      const exec = query.exec.bind(query);
      query.exec = async () => {
        if (String(query.getFilter()._id) === member.id) await guard.pause();
        return exec();
      };
      return query;
    });
    const event = String(new mongoose.Types.ObjectId());
    const send = notifyCommunityEventPublished(community.id, event);
    try {
      await guard.arrived;
      await deleteAccountWithReferences(member.id);
    } finally {
      guard.release();
      spy.mockRestore();
      await send;
    }
    expect(await CommunityNotification.exists({ userId: member.id })).toBeNull();
  });

  it("removes a notification that wins the race against account deletion", async () => {
    const owner = await newUser();
    const member = await newUser();
    const community = await createCommunity(owner, "open");
    await CommunityMembership.create({ communityId: community.id, userId: member.id, status: "active", role: "member" });
    const beforeUpsert = raceBarrier();
    const update = CommunityNotification.updateOne.bind(CommunityNotification);
    const spy = jest.spyOn(CommunityNotification, "updateOne").mockImplementation((...args) => {
      const query = update(...args);
      const exec = query.exec.bind(query);
      query.exec = async () => {
        if (String(query.getFilter().userId) === member.id) await beforeUpsert.pause();
        return exec();
      };
      return query;
    });
    const send = notifyCommunityEventPublished(community.id, String(new mongoose.Types.ObjectId()));
    await beforeUpsert.arrived;
    const deletionStarted = deferred();
    const deleteOne = User.findByIdAndDelete.bind(User);
    const deleteSpy = jest.spyOn(User, "findByIdAndDelete").mockImplementation((...args) => {
      const query = deleteOne(...args);
      const exec = query.exec.bind(query);
      query.exec = async () => { deletionStarted.release(); return exec(); };
      return query;
    });
    const deletion = deleteAccountWithReferences(member.id);
    try {
      await deletionStarted.wait;
    } finally {
      beforeUpsert.release();
      await Promise.all([send, deletion]);
      spy.mockRestore();
      deleteSpy.mockRestore();
    }
    expect(await User.exists({ _id: member.id })).toBeNull();
    expect(await CommunityNotification.exists({ userId: member.id })).toBeNull();
  });

  it("rolls back a failed notification upsert and recovers idempotently", async () => {
    const member = await newUser();
    const communityId = new mongoose.Types.ObjectId();
    await CommunityMembership.create({ communityId, userId: member.id, status: "active", role: "member" });
    const event = String(new mongoose.Types.ObjectId());
    const send = () => notifyCommunityEventPublished(String(communityId), event);
    const update = jest.spyOn(CommunityNotification, "updateOne").mockImplementationOnce(() => {
      throw new Error("synthetic notification failure");
    });
    try {
      await expect(send()).rejects.toThrow("synthetic notification failure");
    } finally {
      update.mockRestore();
    }
    expect(await CommunityNotification.exists({ userId: member.id })).toBeNull();
    expect((await User.findById(member.id).select("+resourceQuotaLockVersion"))?.resourceQuotaLockVersion).toBe(0);
    await send();
    await send();
    expect(await CommunityNotification.countDocuments({ userId: member.id })).toBe(1);
  });

  it("does not fan out an announcement after account deletion redacts its post", async () => {
    const owner = await newUser();
    const author = await newUser();
    const platformAdmin = await newUser("admin");
    const community = await createCommunity(owner, "open");
    await approveCommunity(platformAdmin, community.id);
    await CommunityMembership.create({ communityId: community.id, userId: author.id, status: "active", role: "admin" });
    const guard = raceBarrier();
    const update = CommunityPost.updateOne.bind(CommunityPost);
    const spy = jest.spyOn(CommunityPost, "updateOne").mockImplementation((...args) => {
      const query = update(...args);
      const exec = query.exec.bind(query);
      query.exec = async () => { await guard.pause(); return exec(); };
      return query;
    });
    const create = createCommunityPost(community.id, author.id, { type: "announcement", text: "Announcement fixture" });
    await guard.arrived;
    try {
      await deleteAccountWithReferences(author.id);
    } finally {
      guard.release();
      spy.mockRestore();
      await create;
    }
    expect(await CommunityNotification.countDocuments({ communityId: community.id, type: "announcement" })).toBe(0);
    expect(await CommunityPost.exists({ communityId: community.id, status: "removed", text: "[deleted]" })).toBeTruthy();
  });

  it("rejects a stale reviewer and clears a reviewer whose resolution committed first", async () => {
    const reporter = await newUser();
    const reviewer = await newUser("admin");
    const guard = raceBarrier();
    const update = User.updateOne.bind(User);
    const report = await CommunityContentReport.create({
      communityId: new mongoose.Types.ObjectId(), reporterId: reporter.id, targetType: "post",
      targetId: new mongoose.Types.ObjectId(), reason: "spam",
    });
    const spy = jest.spyOn(User, "updateOne").mockImplementation((...args) => {
      const query = update(...args);
      const exec = query.exec.bind(query);
      query.exec = async () => { await guard.pause(); return exec(); };
      return query;
    });
    const resolution = resolveContentReport(report.id, reviewer.id, "resolved");
    const refused = expect(resolution).rejects.toMatchObject({ code: "ACCOUNT_INACTIVE" });
    await guard.arrived;
    try {
      await deleteAccountWithReferences(reviewer.id);
    } finally {
      guard.release();
      spy.mockRestore();
      await refused;
    }
    expect(await CommunityContentReport.findById(report.id)).toMatchObject({ status: "pending" });

    const activeReviewer = await newUser("admin");
    await resolveContentReport(report.id, activeReviewer.id, "resolved", "review retained");
    await deleteAccountWithReferences(activeReviewer.id);
    const resolved = await CommunityContentReport.findById(report.id);
    expect(resolved).toMatchObject({ status: "resolved", resolutionNote: "review retained" });
    expect(resolved?.resolvedBy).toBeUndefined();
  });

  it.each(["community", "business", "legacy-business"] as const)(
    "rechecks %s organizer eligibility when suspension wins and retains earlier attendance",
    async (kind) => {
      const owner = await newUser();
      const first = await newUser();
      const second = await newUser();
      const organizerId = new mongoose.Types.ObjectId();
      const id = new mongoose.Types.ObjectId();
      const isCommunity = kind === "community";
      const organizer = isCommunity ? Community.collection : Business.collection;
      await organizer.insertOne({
        _id: organizerId, slug: String(organizerId), owner: new mongoose.Types.ObjectId(owner.id),
        status: "active", moderation: { status: "APPROVED" },
      });
      if (isCommunity) {
        await CommunityMembership.create({ communityId: organizerId, userId: owner.id, role: "owner", status: "active" });
      }
      await Event.collection.insertOne({
        _id: id, slug: String(id), createdBy: new mongoose.Types.ObjectId(owner.id), status: "active",
        moderation: { status: "APPROVED" }, stats: { attendees: 0 },
        ...(kind === "legacy-business" ? { businessId: organizerId } : { organizer: { type: kind, id: organizerId } }),
      });
      await expect(registerForEvent(String(id), first.id)).resolves.toEqual({ already: false });

      const gate = raceBarrier();
      const model = (isCommunity ? Community : Business) as unknown as mongoose.Model<unknown>;
      const update = model.updateOne.bind(model);
      const spy = jest.spyOn(model, "updateOne").mockImplementation((...args) => {
        const query = update(...args);
        const exec = query.exec.bind(query);
        query.exec = async () => { await gate.pause(); return exec(); };
        return query;
      });
      const registration = registerForEvent(String(id), second.id);
      const rejection = expect(registration).rejects.toMatchObject({ code: "ORGANIZER_UNAVAILABLE" });
      await Promise.race([gate.arrived, registration.then(() => { throw new Error("Registration bypassed the organizer guard"); })]);
      try {
        await organizer.updateOne({ _id: organizerId }, { $set: { status: isCommunity ? "suspended" : "blocked" } });
      } finally {
        gate.release();
        spy.mockRestore();
        await rejection;
      }
      expect(await EventAnalytics.countDocuments({ eventId: id })).toBe(1);
      expect((await Event.findById(id))?.stats.attendees).toBe(1);
    },
  );

  it("rejects deleted actors across platform moderation domains", async () => {
    const actor = await newUser("admin");
    await deleteAccountWithReferences(actor.id);
    const target = String(new mongoose.Types.ObjectId());
    for (const moderate of [
      () => moderateCommunity(target, "approve", actor.id),
      () => moderateCommunity(target, "suspend", actor.id),
      () => approveEvent(target, actor.id),
      () => rejectEvent(target, actor.id, MODERATION_REJECTION_REASONS[0]),
      () => approveBusiness(target, actor.id),
      () => rejectBusiness(target, actor.id, MODERATION_REJECTION_REASONS[0]),
      () => moderateFreelancer(target, "approve", actor.id),
      () => moderateFreelancer(target, "block", actor.id),
    ]) {
      await expect(moderate()).rejects.toMatchObject({ code: "ACCOUNT_INACTIVE" });
    }
  });

  it.each(["block", "delete"] as const)("rolls back attendance when Event %s commits first", async (action) => {
    const attendee = await newUser();
    const id = new mongoose.Types.ObjectId();
    await Event.collection.insertOne({
      _id: id, slug: String(id), status: "active", moderation: { status: "APPROVED" }, stats: { attendees: 0 },
    });
    const guard = raceBarrier();
    const create = EventAnalytics.create.bind(EventAnalytics);
    const spy = jest.spyOn(EventAnalytics, "create").mockImplementation(async (...args) => {
      await guard.pause();
      return create(...args);
    });
    const registration = registerForEvent(String(id), attendee.id);
    const refused = expect(registration).rejects.toMatchObject({ code: action === "block" ? "EVENT_UNAVAILABLE" : "NOT_FOUND" });
    await Promise.race([guard.arrived, registration.then(() => { throw new Error("Registration bypassed attendance persistence"); })]);
    try {
      if (action === "block") await Event.updateOne({ _id: id }, { $set: { status: "blocked" } });
      else await Event.deleteOne({ _id: id });
    } finally {
      guard.release();
      spy.mockRestore();
      await refused;
    }
    expect(await EventAnalytics.countDocuments({ eventId: id })).toBe(0);
    if (action === "block") expect((await Event.findById(id))?.stats.attendees).toBe(0);
  });

});

describe("F1.1 Community Foundation", () => {
  const versions: typeof import("@ndrs92/contracts") = process.env.VECI_F11_LEGACY_CONTRACTS
    ? require(process.env.VECI_F11_LEGACY_CONTRACTS)
    : require("@ndrs92/contracts");
  const foundation: typeof import("@ndrs92/contracts") = require("@ndrs92/contracts");
  const legacy = "/communities";
  const v2 = "/communities/v2";
  const national = { kind: "national", countryCode: "DE" };
  const makePayload = (name: string) => communityPayload(name);
  const references = createCommunityGeographicReferences([
    { feature: { result_type: "city", place_id: "fixture-berlin", city: "Berlin", country_code: "de", state_code: "BE" },
      aliases: [{ cityId: "berlin", country: "Germany" }],
      subdivision: { countryCode: "DE", providerStateCode: "BE", canonicalCode: "fixture-berlin" } },
    { feature: { result_type: "city", place_id: "fixture-paris", city: "Paris", country_code: "fr", state_code: "IDF" },
      aliases: [{ cityId: "paris", country: "France" }],
      subdivision: { countryCode: "FR", providerStateCode: "IDF", canonicalCode: "fixture-paris" } },
  ], new Set(["DE", "FR"]), (key) => key === "fixture-category");

  beforeEach(() => {
    app.locals.communityFoundationReferenceData = references;
  });

  afterEach(() => {
    delete app.locals.communityFoundationReferenceData;
  });

  it("keeps actual legacy create, update, list and published detail strict after enrichment", async () => {
    const owner = await newUser();
    const admin = await newUser("admin");
    const payload = makePayload("F11 legacy");
    versions.CreateCommunityRequestSchema.parse(payload);
    const created = await request("POST", legacy, owner.token, payload);
    expect(created.status).toBe(201);
    const stored = versions.OwnerCommunitySchema.parse(created.body.data);
    const ownerPath = v2 + "/" + stored.id + "/owner";
    const oldManager = foundation.OwnerCommunityFoundationResponseSchema.parse(
      (await request("GET", ownerPath, owner.token)).body,
    );
    expect(oldManager.data).not.toHaveProperty("geographicScope");
    expect(oldManager.data).not.toHaveProperty("categoryId");

    const enriched = await request("PATCH", v2 + "/" + stored.id, owner.token, {
      geographicScope: national, categoryId: "fixture-category",
    });
    expect(enriched.status).toBe(200);
    expect(foundation.OwnerCommunityFoundationResponseSchema.parse(enriched.body).data.geographicScope)
      .toEqual(national);

    const enrichedRecord = await Community.findById(stored.id);
    expect(enrichedRecord).toMatchObject({
      cityId: payload.cityId, country: payload.country,
      verifiedAnchor: { cityKey: "geoapify:fixture-berlin", countryCode: "DE" },
    });

    const legacyPatch = versions.UpdateCommunityRequestSchema.parse({ name: "F11 renamed", interests: ["books"] });
    const updated = await request("PATCH", legacy + "/" + stored.id, owner.token, legacyPatch);
    expect(updated.status).toBe(200);
    const legacyOwner = versions.OwnerCommunitySchema.parse(updated.body.data);
    expect(legacyOwner.slug).toBe(stored.slug);
    expect(legacyOwner.name).toBe("F11 renamed");
    const mine = await request("GET", legacy + "/me", owner.token);
    expect(mine.status).toBe(200);
    expect(versions.MyCommunitySchema.array().parse(mine.body.data)[0]?.id).toBe(stored.id);
    expect((await request("GET", v2 + "/slug/" + stored.slug)).status).toBe(404);

    expect((await approveCommunity(admin, stored.id)).status).toBe(200);
    const publication = await Publication.findOne({ entityType: "COMMUNITY", entityId: stored.id });
    const slug = publication!.slug;
    const old = await request("GET", legacy + "/slug/" + slug);
    expect(old.status).toBe(200);
    expect(versions.PublicCommunitySchema.parse(old.body.data).slug).toBe(slug);
    const newDetail = await request("GET", v2 + "/slug/" + slug);
    expect(newDetail.status).toBe(200);
    expect(foundation.PublicCommunityFoundationResponseSchema.parse(newDetail.body).data)
      .toMatchObject({ geographicScope: national, categoryId: "fixture-category" });

    expect((await request("POST", "/admin/communities/" + stored.id + "/suspend", admin.token)).status).toBe(200);
    expect((await request("GET", v2 + "/slug/" + slug)).status).toBe(404);
    expect((await request("GET", ownerPath, owner.token)).status).toBe(403);
    expect((await request("POST", "/admin/communities/" + stored.id + "/restore", admin.token)).status).toBe(200);
    expect((await request("GET", v2 + "/slug/" + slug)).status).toBe(200);
  });

  it("uses reviewed references and clears a stale anchor on a legacy location update", async () => {
    app.locals.communityFoundationReferenceData = communityFoundationReferences;
    const owner = await newUser();
    const created = await request("POST", v2, owner.token, {
      ...makePayload("Reviewed Bonn"), cityId: "Bonn", country: "Germany",
      geographicScope: { kind: "regional", countryCode: "DE", subdivisionCode: "DE-NW" },
    });
    expect(created.status).toBe(201);
    const dto = foundation.OwnerCommunityFoundationResponseSchema.parse(created.body).data;
    expect((await Community.findById(dto.id))?.verifiedAnchor?.subdivisionCode).toBe("DE-NW");
    const updated = await request("PATCH", legacy + "/" + dto.id, owner.token, { cityId: "unresolved-city" });
    expect(updated.status).toBe(200);
    expect(versions.OwnerCommunitySchema.parse(updated.body.data).cityId).toBe("unresolved-city");
    expect((await Community.findById(dto.id))?.verifiedAnchor).toBeUndefined();
  });

  it.each([
    { kind: "local", countryCode: "DE" },
    { kind: "regional", countryCode: "DE", subdivisionCode: "fixture-berlin" },
    national,
    { kind: "international", countryCodes: ["DE", "FR"] },
  ])("creates each approved scope shape %j with fixtures and derives a bounded summary", async (geographicScope) => {
    const owner = await newUser();
    const response = await request("POST", v2, owner.token, {
      ...makePayload("F11 geographic form"), geographicScope, description: "word ".repeat(55),
    });
    expect(response.status).toBe(201);
    const dto = foundation.OwnerCommunityFoundationResponseSchema.parse(response.body).data;
    expect(dto).toMatchObject({ geographicScope, cityId: "berlin", country: "Germany", moderationStatus: "pending" });
    expect(dto.summary?.length).toBeLessThanOrEqual(160);
    expect((await Community.findById(dto.id))?.geographicScope).toEqual(geographicScope);
  });

  it("rejects malformed, unsupported and inconsistent writes and fails closed without reference data", async () => {
    const owner = await newUser();
    const payload = makePayload("F11 invalid");
    for (const geographicScope of [
      { kind: "international", countryCodes: ["DE", " de "] },
      { kind: "international", countryCodes: ["DE", "XX"] },
      { kind: "regional", countryCode: "DE", subdivisionCode: "wrong-subdivision" },
      { kind: "local", countryCode: "FR" },
    ]) {
      expect((await request("POST", v2, owner.token, { ...payload, geographicScope })).status).toBe(400);
    }
    expect((await request("POST", v2, owner.token, { ...payload, categoryId: "unapproved" })).status).toBe(400);
    expect(await Community.countDocuments({ owner: owner.id })).toBe(0);
    delete app.locals.communityFoundationReferenceData;
    const denied = await request("POST", v2, owner.token, { ...payload, geographicScope: national });
    expect(denied.status).toBe(503);
    expect(denied.body.code).toBe("COMMUNITY_REFERENCE_DATA_UNAVAILABLE");
    const unclassified = await request("POST", v2, owner.token, payload);
    expect(unclassified.status).toBe(201);
    expect(foundation.OwnerCommunityFoundationResponseSchema.parse(unclassified.body).data)
      .not.toHaveProperty("geographicScope");
  });

  it("allows managers only and preserves fields through concurrent disjoint patches and explicit clears", async () => {
    const owner = await newUser();
    const member = await newUser();
    const moderator = await newUser();
    const created = await request("POST", v2, owner.token, {
      ...makePayload("F11 authorization"), geographicScope: national, categoryId: "fixture-category",
      images: { profile: "https://example.test/logo.png" },
    });
    expect(created.status).toBe(201);
    const dto = foundation.OwnerCommunityFoundationResponseSchema.parse(created.body).data;
    const path = v2 + "/" + dto.id;
    await CommunityMembership.create([
      { communityId: dto.id, userId: member.id, status: "active", role: "member" },
      { communityId: dto.id, userId: moderator.id, status: "active", role: "admin" },
    ]);
    expect((await request("PATCH", path, undefined, { name: "anonymous" })).status).toBe(401);
    expect((await request("PATCH", path, member.token, { name: "member" })).status).toBe(403);
    expect((await request("PATCH", path, owner.token, { ownerId: member.id })).status).toBe(400);

    const results = await Promise.all([
      request("PATCH", path, moderator.token, { description: "Edited description" }),
      request("PATCH", path, owner.token, { contact: { website: "https://example.test" } }),
    ]);
    expect(results.map(({ status }) => status)).toEqual([200, 200]);
    const current = foundation.OwnerCommunityFoundationResponseSchema.parse(
      (await request("GET", path + "/owner", owner.token)).body,
    ).data;
    expect(current).toMatchObject({ categoryId: "fixture-category", geographicScope: national,
      description: "Edited description", contact: { website: "https://example.test" },
      images: { profile: "https://example.test/logo.png" } });
    const cleared = await request("PATCH", path, owner.token, { geographicScope: null, categoryId: null });
    expect(cleared.status).toBe(200);
    const after = await Community.findById(dto.id);
    expect(after?.geographicScope).toBeUndefined();
    expect(after?.categoryId).toBeUndefined();
    expect(after?.contact.website).toBe("https://example.test");
  });

  it("retains stored scope across legacy anchor edits and flags only the opt-in manager", async () => {
    const owner = await newUser();
    const admin = await newUser("admin");
    const created = await request("POST", v2, owner.token, { ...makePayload("F11 reconciliation"), geographicScope: national });
    expect(created.status).toBe(201);
    const entry = foundation.OwnerCommunityFoundationResponseSchema.parse(created.body).data;
    const path = v2 + "/" + entry.id;
    expect((await approveCommunity(admin, entry.id)).status).toBe(200);
    const slug = (await Publication.findOne({ entityType: "COMMUNITY", entityId: entry.id }))!.slug;
    expect((await request("PATCH", path, owner.token, { cityId: "paris", country: "France" })).status).toBe(400);
    expect((await request("PATCH", legacy + "/" + entry.id, owner.token, { cityId: "paris", country: "France" })).status).toBe(200);
    expect((await Community.findById(entry.id))?.geographicScope).toEqual(national);
    const manager = foundation.OwnerCommunityFoundationResponseSchema.parse(
      (await request("GET", path + "/owner", owner.token)).body,
    ).data;
    expect(manager).toMatchObject({ geographyNeedsReconciliation: true, cityId: "paris", country: "France" });
    expect(manager).not.toHaveProperty("geographicScope");
    const publicView = foundation.PublicCommunityFoundationResponseSchema.parse(
      (await request("GET", v2 + "/slug/" + slug)).body,
    ).data;
    expect(publicView).not.toHaveProperty("geographicScope");
    expect(publicView).not.toHaveProperty("geographyNeedsReconciliation");
    const repaired = await request("PATCH", path, owner.token, { geographicScope: { kind: "national", countryCode: "FR" } });
    expect(repaired.status).toBe(200);
    const updated = foundation.OwnerCommunityFoundationResponseSchema.parse(repaired.body).data;
    expect(updated.geographicScope).toEqual({ kind: "national", countryCode: "FR" });
    expect(updated).not.toHaveProperty("geographyNeedsReconciliation");
  });
});

describe("F1.5 Community Discover", () => {
  let priorReferences: unknown;
  beforeEach(() => {
    priorReferences = app.locals.communityFoundationReferenceData;
    app.locals.communityFoundationReferenceData = communityFoundationReferences;
  });
  afterEach(() => { app.locals.communityFoundationReferenceData = priorReferences; });

  const route = "/communities/v2/discover";
  const objectId = (value: number) => new mongoose.Types.ObjectId(value.toString(16).padStart(24, "0"));
  const anchor = (cityId: string) => communityFoundationReferences.resolveAnchor({ cityId, country: "DE" })!.verifiedAnchor!;
  const seed = async (value: number, overrides: Record<string, unknown> = {}, publication: Record<string, unknown> | null = {}) => {
    const _id = objectId(value);
    const record = {
      _id, name: "Fútbol Latino Köln", slug: `legacy-${value}`, cityId: "Köln", country: "Germany",
      owner: objectId(100), status: "active", moderation: { status: "APPROVED" },
      description: "  Public   fixture  ", images: { profile: "https://example.test/hidden" },
      contact: { email: "private@example.test" }, memberCount: 1, interests: ["culture"],
      membershipPolicy: "open", createdAt: new Date("2026-01-01"), ...overrides,
    };
    await Community.collection.insertOne({ ...record, discoverMetadata: buildCommunityDiscoverMetadata(record) });
    if (publication) await Publication.create({
      entityType: "COMMUNITY", entityId: String(_id), status: "PUBLISHED", slug: `canonical-${value}`, ...publication,
    });
    return _id;
  };
  const page = async (params: Record<string, string> = {}) => {
    const response = await request("GET", route + "?" + new URLSearchParams(params));
    expect(response.status).toBe(200);
    return CommunityDiscoverResponseSchema.parse(response.body).data;
  };
  const slugs = (result: Awaited<ReturnType<typeof page>>) => result.items.map(({ slug }) => slug);

  it("includes published Events from active, approved Community organizers in public discovery", async () => {
    const organizer = await seed(1);
    const event = await Event.create({
      title: "Berlin Fixture Meetup", description: "Public fixture", slug: "berlin-fixture-meetup",
      eventType: "community", category: "meetup", cityId: "Berlin", address: "Fixture venue",
      location: { type: "Point", coordinates: [13.405, 52.52] },
      price: { type: "free", currency: "EUR" },
      dateStart: new Date(Date.now() + 7 * 86400000),
      createdBy: objectId(100), organizer: { type: "community", id: organizer },
      status: "active", moderation: { status: "APPROVED" },
    });
    await Publication.create({
      entityType: "EVENT", entityId: String(event._id), slug: event.slug, status: "PUBLISHED",
    });
    const response = await request("GET", "/public/events");
    expect(response.status).toBe(200);
    expect(data<{ slug: string }[]>(response)).toContainEqual(expect.objectContaining({ slug: event.slug }));

    await Community.collection.updateOne({ _id: organizer }, { $set: { "moderation.status": "PENDING" } });
    const pending = await request("GET", "/public/events");
    expect(pending.status).toBe(200);
    expect(data<{ slug: string }[]>(pending)).not.toContainEqual(expect.objectContaining({ slug: event.slug }));
  });


  it("limits the opted-in public profile to published upcoming, ongoing and recent events", async () => {
    const organizer = await seed(1);
    const now = Date.now();
    const day = 86400000;
    async function add(slug: string, start: number, end?: number, published = true) {
      const event = await Event.create({
        title: slug, slug, eventType: "community", category: "meetup", cityId: "Berlin", address: "Fixture venue",
        location: { type: "Point", coordinates: [13.405, 52.52] },
        price: { type: "free", currency: "EUR" },
        dateStart: new Date(now + start * day), dateEnd: end === undefined ? undefined : new Date(now + end * day),
        createdBy: objectId(100), organizer: { type: "community", id: organizer },
        status: "active", moderation: { status: "APPROVED" },
      });
      if (published) await Publication.create({ entityType: "EVENT", entityId: String(event._id), slug, status: "PUBLISHED" });
    }
    await add("old", -32, -31);
    await add("ongoing", -35, 2);
    await add("recent", -40, -1);
    await add("recent-without-end", -29);
    await add("nearest-unpublished", 0.1, undefined, false);
    await add("next", 1);
    await add("later", 3);
    const endpoint = "/public/communities/" + organizer + "/events";
    const response = await request("GET", endpoint + "?window=profile&limit=2");
    expect(response.status).toBe(200);
    expect(data<{ slug: string }[]>(response).map(item => item.slug)).toEqual(["ongoing", "next", "recent", "recent-without-end"]);
    const legacy = await request("GET", endpoint + "?limit=20");
    expect(data<{ slug: string }[]>(legacy).map(item => item.slug)).toContain("old");
    expect(await Event.exists({ slug: "old" })).toBeTruthy();
  });

  it("applies Publication and lifecycle eligibility before sizing the page and strictly projects public fields", async () => {
    await seed(1, { categoryId: "retired" });
    await seed(2, { lifecycleState: "owned", categoryId: "sports", geographicScope: { kind: "local", countryCode: "DE" } });
    await seed(3, {}, { status: "UNPUBLISHED" });
    await seed(4, {}, { status: "PRIVATE" });
    await seed(5, {}, { entityType: "EVENT" });
    await seed(6, {}, null);
    await seed(7, { owner: null, lifecycleState: "ownerless" });
    await seed(8, { status: "suspended" });
    await seed(9, { status: "blocked" });
    await seed(10, { lifecycleState: "closed" });
    await seed(11, { moderation: { status: "PENDING" } });
    await seed(12, { moderation: { status: "REJECTED" } });

    const first = await page({ limit: "1" });
    expect(first.items).toEqual([{
      type: "community", id: String(objectId(2)), slug: "canonical-2", name: "Fútbol Latino Köln",
      cityId: anchor("Köln").cityKey, country: "DE", categoryId: "sports",
      geographicScope: { kind: "local", countryCode: "DE" }, summary: "Public fixture",
    }]);
    expect(first.nextCursor).toBeDefined();
    const terminal = await page({ limit: "1", cursor: first.nextCursor! });
    expect(terminal.items[0]).not.toHaveProperty("categoryId");
    expect(slugs(terminal)).toEqual(["canonical-1"]);
    expect(terminal).not.toHaveProperty("nextCursor");

    const legacy = await request("GET", "/communities/discover?cityId=K%C3%B6ln&interest=culture");
    expect(legacy.status).toBe(200);
    const legacyCard = data<{ items: unknown[] }>(legacy).items.find((item) => (item as { slug: string }).slug === "canonical-2");
    expect(PublicCommunitySchema.parse(legacyCard)).toMatchObject({ cityId: "Köln", country: "Germany", interests: ["culture"] });
    const detail = await request("GET", "/communities/slug/canonical-2");
    expect(detail.status).toBe(200);
    expect(PublicCommunitySchema.parse(detail.body.data)).toEqual(legacyCard);
  });

  it("keeps an operational Community visible while voluntary closure is under review", async () => {
    const { owner, id, path } = await lifecycleFixture();
    expect((await request("POST", path + "/closures", owner.token, {})).status).toBe(201);
    expect((await page()).items.map((item) => item.id)).toEqual([id]);
  });

  it("combines approved dimensions and reconciles equivalent, distinct and unresolved anchors", async () => {
    const mongoOptions = await mongoose.connection.db!.admin().command({ getCmdLineOpts: 1 });
    expect(mongoOptions.argv).toContain("--noscripting");
    const bonn = anchor("Bonn").cityKey;
    const alternateBonn = "geoapify:5181221631ec681c405980be88111d5e4940f00103f901316c920100000000c00208920304426f6e6e";
    await seed(1, { cityId: "Bonn", categoryId: "sports", geographicScope: { kind: "regional", countryCode: "DE", subdivisionCode: "DE-NW" } });
    await seed(2, { cityId: alternateBonn, country: "DE", name: "Fútbol Bonn", categoryId: "culture", geographicScope: { kind: "local", countryCode: "DE" } });
    await seed(3, { cityId: "Frankfurt am Main", categoryId: "sports", geographicScope: { kind: "national", countryCode: "DE" } });
    await seed(4, { cityId: "Frankfurt (Oder)", geographicScope: { kind: "international", countryCodes: ["DE", "ES"] } });
    await seed(5, { cityId: "Frankfurt", geographicScope: { kind: "local", countryCode: "DE" } });
    await seed(6, { cityId: "Bonn", geographicScope: { kind: "regional", countryCode: "DE", subdivisionCode: "DE-BE" } });

    expect(slugs(await page({ cityId: bonn }))).toEqual(["canonical-6", "canonical-2", "canonical-1"]);
    expect(slugs(await page({ cityId: alternateBonn, categoryId: "sports", scopeKind: "regional", search: "FUTBOL" }))).toEqual(["canonical-1"]);
    expect(slugs(await page({ categoryId: "sports" }))).toEqual(["canonical-3", "canonical-1"]);
    const scopes = { local: 2, regional: 1, national: 3, international: 4 };
    for (const [scopeKind, value] of Object.entries(scopes)) {
      expect(slugs(await page({ scopeKind }))).toEqual([`canonical-${value}`]);
    }
    expect(slugs(await page({ cityId: anchor("Frankfurt am Main").cityKey }))).toEqual(["canonical-3"]);
    expect(slugs(await page({ cityId: anchor("Frankfurt (Oder)").cityKey }))).toEqual(["canonical-4"]);
    const unresolved = (await page()).items.find(({ slug }) => slug === "canonical-5");
    expect(unresolved).toMatchObject({ cityId: "Frankfurt", country: "Germany" });
    expect(unresolved).not.toHaveProperty("geographicScope");
  });

  it("matches normalized literal prefixes of the public name only", async () => {
    await seed(1);
    await seed(2, { name: "Mu\u0301sica Latina Berlín" });
    await seed(3, { name: "Köln Latino" });
    await seed(4, { name: "Latin Creatives Berlin" });
    await seed(5, { name: "A.+[B] Collective" });
    for (const [search, expected] of [
      [" futbol ", [1]], ["FÚTBOL", [1]], ["musica", [2]], ["koln", [3]], ["latin", [4]],
      ["latino", []], ["koeln", []], ["public", []], ["a.+[", [5]], [".*", []],
    ] as const) {
      expect(slugs(await page({ search }))).toEqual(expected.map((value) => `canonical-${value}`));
    }
  });

  it("binds the seek cursor to effective filters and reapplies current eligibility without duplicates", async () => {
    for (let value = 1; value <= 5; value++) await seed(value);
    const first = await page({ search: "Futbol", limit: "2" });
    expect(slugs(first)).toEqual(["canonical-5", "canonical-4"]);
    expect(first.nextCursor).toBeDefined();
    const second = await page({ search: "  FÚTBOL ", limit: "1", cursor: first.nextCursor! });
    expect(slugs(second)).toEqual(["canonical-3"]);
    await Publication.updateOne({ entityId: String(objectId(2)) }, { status: "UNPUBLISHED" });
    await seed(6);
    const third = await page({ search: "futbol", limit: "2", cursor: second.nextCursor! });
    expect(slugs(third)).toEqual(["canonical-1"]);
    expect(third).not.toHaveProperty("nextCursor");
    expect(slugs(await page({ search: "futbol", limit: "1" }))).toEqual(["canonical-6"]);
    for (const query of [
      new URLSearchParams({ cursor: first.nextCursor!, search: "music" }),
      new URLSearchParams({ cursor: first.nextCursor!.replace(/^v1/, "v2"), search: "futbol" }),
      new URLSearchParams({ cursor: first.nextCursor!.replace(/[a-f0-9]{24}$/, String(objectId(2))), search: "futbol" }),
      new URLSearchParams({ cursor: "malformed", search: "futbol" }),
    ]) {
      const result = await request("GET", route + "?" + query);
      expect(result.status).toBe(400);
      expect(CommunityDiscoverErrorResponseSchema.parse(result.body).code).toBe("INVALID_CURSOR");
    }
  });

  it("keeps the existing Discover feeds, categories and suggestions independent of Community cards", async () => {
    const paths = ["all", "events", "business", "freelancers"].map((type) => "/discover?type=" + type);
    paths.push("/discover/categories?type=all", "/discover/suggestions?type=all&q=fut");
    const previous = await Promise.all(paths.map((path) => request("GET", path)));
    expect(previous.map(({ status }) => status)).toEqual(paths.map(() => 200));
    await seed(1, { categoryId: "culture" });
    expect(slugs(await page())).toEqual(["canonical-1"]);
    expect(await Promise.all(paths.map((path) => request("GET", path)))).toEqual(previous);
  });

  it("uses the descending keyset and indexed Publication join for a selective fixture", async () => {
    await Community.collection.insertMany(Array.from({ length: 230 }, (_, index) => ({
      _id: objectId(index + 10), name: "Other Community", slug: `other-${index}`, cityId: "Köln",
      country: "Germany", owner: objectId(900), lifecycleState: "owned",
      status: index % 2 ? "blocked" : "active", moderation: { status: "APPROVED" },
    })));
    await reconcileCommunityDiscoverBatch({ limit: 500, apply: true });
    await seed(249, { categoryId: "sports", cityId: "Bonn" });
    await seed(250, { categoryId: "sports", cityId: "Bonn" });
    await seed(251, { categoryId: "sports", cityId: "Bonn" }, { status: "PRIVATE" });
    const categoryId = "sports";
    const cityId = anchor("Bonn").cityKey;
    const search = "futbol";
    const first = await page({ categoryId, cityId, search, limit: "1" });
    expect(slugs(first)).toEqual(["canonical-250"]);

    const aggregate = jest.spyOn(Community, "aggregate");
    try {
      expect(slugs(await page({ categoryId, cityId, search, limit: "1", cursor: first.nextCursor! }))).toEqual(["canonical-249"]);
      expect(slugs(await page({ limit: "1" }))).toEqual(["canonical-250"]);
      const [pipeline] = aggregate.mock.calls[0];
      const [browsePipeline] = aggregate.mock.calls[1];
      const browsePlan = await Community.aggregate(browsePipeline).explain("executionStats");
      const browseCursor = browsePlan.stages.find((stage: { $cursor?: unknown }) => stage.$cursor).$cursor;
      const browseWinning = JSON.stringify(browseCursor.queryPlanner.winningPlan);
      expect(browseWinning).toContain('"indexName":"status_1_moderation.status_1__id_-1"');
      expect(browseWinning).not.toContain('"stage":"SORT"');
      const plan = await Community.aggregate(pipeline).hint(DISCOVER_PREFIX_INDEX).explain("executionStats");
      const cursor = plan.stages.find((stage: { $cursor?: unknown }) => stage.$cursor).$cursor;
      const publication = plan.stages.find((stage: { $lookup?: unknown }) => stage.$lookup);
      const winning = JSON.stringify(cursor.queryPlanner.winningPlan);
      const summary = {
        index: /"indexName":"([^"]+)"/.exec(winning)?.[1],
        sortedInIndex: !/"stage":"SORT"/.test(winning),
        communityKeysExamined: cursor.executionStats.totalKeysExamined,
        communityDocsExamined: cursor.executionStats.totalDocsExamined,
        publicationIndexes: publication.indexesUsed,
        publicationDocsExamined: Number(publication.totalDocsExamined),
      };
      expect(summary.communityDocsExamined).toBeLessThanOrEqual(3);
      expect(summary).toMatchObject({
        index: DISCOVER_PREFIX_INDEX, publicationIndexes: ["entityType_1_entityId_1"], publicationDocsExamined: 1,
      });
    } finally {
      aggregate.mockRestore();
    }
  });


  it("negotiates the P7 card without changing the existing strict representation", async () => {
    const local = { kind: "local", countryCode: "DE" };
    const cover = "https://res.cloudinary.com/veci/image/upload/v1/cover.jpg";
    const profile = "https://res.cloudinary.com/veci/image/upload/v1/profile.jpg";
    await seed(1, { cityId: "Bonn", geographicScope: local });
    await seed(2, { cityId: "Frankfurt", geographicScope: local });
    await Community.updateOne({ _id: objectId(1) }, { $set: { "images.cover": cover, "images.profile": profile } });
    await Community.updateOne({ _id: objectId(2) }, { $set: { "images.cover": cover.replace("/upload/", "/private/"), "images.profile": profile } });
    const read = async (params: Record<string, string>, accept: string = COMMUNITY_DISCOVER_P7_MEDIA_TYPE) => {
      const response = await fetch(apiBase + route + "?" + new URLSearchParams(params), { headers: { Accept: accept } });
      expect(response.status).toBe(200);
      expect(response.headers.get("vary")?.split(/,\s*/)).toContain("Accept");
      return { type: response.headers.get("content-type"), body: await response.json() };
    };
    const legacy = await read({}, "application/json");
    expect(legacy.type).toMatch(/^application\/json/);
    const oldPage = CommunityDiscoverResponseSchema.parse(legacy.body).data;
    expect(oldPage.items[1]).toMatchObject({ cityId: anchor("Bonn").cityKey, country: "DE" });
    expect((await read({}, "*/*")).body).toEqual(legacy.body);
    expect((await read({}, COMMUNITY_DISCOVER_P7_MEDIA_TYPE + ";q=0.1, application/json")).body).toEqual(legacy.body);

    const negotiated = await read({});
    expect(negotiated.type).toContain(COMMUNITY_DISCOVER_P7_MEDIA_TYPE);
    expect(CommunityDiscoverResponseSchema.safeParse(negotiated.body).success).toBe(false);
    const p7 = CommunityDiscoverP7ResponseSchema.parse(negotiated.body).data;
    expect(p7.items[0]).toMatchObject({ displayLocation: { cityId: "Frankfurt", country: "Germany" } });
    expect(p7.items[0]).not.toHaveProperty("canonicalCityId");
    expect(p7.items[0]).not.toHaveProperty("geographicScope");
    expect(p7.items[1]).toMatchObject({
      displayLocation: { cityId: "Bonn", country: "Germany" },
      canonicalCityId: anchor("Bonn").cityKey,
      geographicScope: local,
    });
    const first = CommunityDiscoverP7ResponseSchema.parse((await read({ limit: "1" })).body).data;
    const second = CommunityDiscoverP7ResponseSchema.parse((await read({ cursor: first.nextCursor! })).body).data;
    expect(second.items.map(({ id }) => id)).toEqual([String(objectId(1))]);
    const images = await read({}, COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE + ", " + COMMUNITY_DISCOVER_P7_MEDIA_TYPE + ";q=0.9");
    expect(images.type).toContain(COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE);
    expect(CommunityDiscoverImageResponseSchema.parse(images.body).data.items.map(item => item.imageUrl)).toEqual([profile, cover]);
    expect(CommunityDiscoverP7ResponseSchema.safeParse(images.body).success).toBe(false);
    await Community.updateOne({ _id: objectId(2) }, { $unset: { "images.profile": "" } });
    const noPublicImage = await read({}, COMMUNITY_DISCOVER_CARD_IMAGE_MEDIA_TYPE);
    expect(CommunityDiscoverImageResponseSchema.parse(noPublicImage.body).data.items[0]).not.toHaveProperty("imageUrl");
    const filtered = await read({ cityId: anchor("Bonn").cityKey });
    expect(CommunityDiscoverP7ResponseSchema.parse(filtered.body).data.items).toEqual([p7.items[1]]);
  });

  it("initializes and refreshes lookup metadata on legacy and Foundation profile writes", async () => {
    const owner = await newUser();
    const admin = await newUser("admin");
    const legacy = await createCommunity(await newUser(), "open");
    expect(await Community.findById(legacy.id).lean()).toMatchObject({
      discoverMetadata: { version: DISCOVER_METADATA_VERSION, cityKey: anchor("Berlin").cityKey },
    });

    const creation = await request("POST", "/communities/v2", owner.token, {
      ...communityPayload("Música New"),
      cityId: "Bonn",
      geographicScope: { kind: "regional", countryCode: "DE", subdivisionCode: "DE-NW" },
    });
    expect(creation.status).toBe(201);
    const { id } = data<{ id: string }>(creation);
    expect((await approveCommunity(admin, id)).status).toBe(200);
    expect((await page({ cityId: anchor("Bonn").cityKey, scopeKind: "regional", search: "MUSICA" })).items.map((item) => item.id)).toEqual([id]);

    expect((await request("PATCH", "/communities/" + id, owner.token, { name: "Köln New", cityId: "Frankfurt" })).status).toBe(200);
    const unresolved = (await Community.findById(id).lean())?.discoverMetadata;
    expect(unresolved).toEqual({ version: DISCOVER_METADATA_VERSION, name: "koln new" });
    expect((await page({ cityId: anchor("Bonn").cityKey })).items).toEqual([]);
    expect((await page({ search: "musica" })).items).toEqual([]);
    expect((await page({ search: "koln" })).items.map((item) => item.id)).toEqual([id]);

    const update = await request("PATCH", "/communities/v2/" + id, owner.token, {
      name: "Fútbol New", cityId: "Frankfurt (Oder)", geographicScope: { kind: "national", countryCode: "DE" },
    });
    expect(update.status).toBe(200);
    expect((await page({ cityId: anchor("Frankfurt (Oder)").cityKey, scopeKind: "national", search: "FUTBOL" })).items.map((item) => item.id)).toEqual([id]);
    expect((await page({ scopeKind: "regional" })).items).toEqual([]);
  });

  it("reconciles historical rows in bounded, idempotent batches without dropping them during rollout", async () => {
    await seed(1, { cityId: "Bonn", geographicScope: { kind: "local", countryCode: "DE" } });
    await seed(2, { cityId: "Frankfurt", geographicScope: { kind: "local", countryCode: "DE" } });
    await Community.collection.updateMany({}, { $unset: { discoverMetadata: "" } });
    const filtered = await request("GET", route + "?search=futbol");
    expect(filtered.status).toBe(503);
    expect(CommunityDiscoverErrorResponseSchema.parse(filtered.body).code).toBe("COMMUNITY_REFERENCE_DATA_UNAVAILABLE");
    expect(slugs(await page())).toEqual(["canonical-2", "canonical-1"]);
    expect(await reconcileCommunityDiscoverBatch({ limit: 1 })).toEqual({ scanned: 1, stale: 1, modified: 0, nextAfter: String(objectId(1)) });
    const first = await reconcileCommunityDiscoverBatch({ limit: 1, apply: true });
    expect(first).toMatchObject({ scanned: 1, stale: 1, modified: 1 });
    expect((await request("GET", route + "?scopeKind=local")).status).toBe(503);
    expect(await reconcileCommunityDiscoverBatch({ limit: 1, after: first.nextAfter, apply: true })).toEqual({
      scanned: 1, stale: 1, modified: 1, nextAfter: undefined,
    });
    expect(await reconcileCommunityDiscoverBatch({ apply: true })).toEqual({ scanned: 2, stale: 0, modified: 0, nextAfter: undefined });
    expect(slugs(await page({ scopeKind: "local", cityId: anchor("Bonn").cityKey }))).toEqual(["canonical-1"]);
    expect(slugs(await page({ search: "FÚTBOL" }))).toEqual(["canonical-2", "canonical-1"]);
    const stored = await Community.collection.findOne({ _id: objectId(2) });
    expect(stored).toMatchObject({ cityId: "Frankfurt", country: "Germany", geographicScope: { kind: "local" } });
    expect(stored?.discoverMetadata).toEqual({ version: DISCOVER_METADATA_VERSION, name: "futbol latino koln" });
  });


  it("returns strict request errors for unknown, repeated and out-of-bounds inputs", async () => {
    for (const query of ["limit=51", "limit=2&limit=3", "interest=sports", "search=" + "a".repeat(121),
      "scopeKind=global", "categoryId=retired", "cityId=Frankfurt"]) {
      const result = await request("GET", route + "?" + query);
      expect(result.status).toBe(400);
      expect(CommunityDiscoverErrorResponseSchema.parse(result.body).code).toBe("VALIDATION_ERROR");
    }
    const references = app.locals.communityFoundationReferenceData;
    try {
      delete app.locals.communityFoundationReferenceData;
      const result = await request("GET", route + "?scopeKind=local");
      expect(result.status).toBe(503);
      expect(CommunityDiscoverErrorResponseSchema.parse(result.body).code).toBe("COMMUNITY_REFERENCE_DATA_UNAVAILABLE");
    } finally {
      app.locals.communityFoundationReferenceData = references;
    }
  });
});
