import express from "express";
import http from "node:http";
import net from "node:net";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { BusinessOfferAdminPromotionListResponseSchema, CreateBusinessRequestSchema, OwnerBusinessResponseSchema, type BusinessMenuDraft } from "@ndrs92/contracts";
import { errorMiddleware } from "../../middleware/error.middleware";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireAdmin } from "../../middleware/require-admin.middleware";
import { MODERATION_STATUS } from "../../shared/constants/moderation";
import { Publication } from "../../shared/public-content/publication/publication.model";
import { PUBLIC_CONTENT_TYPES } from "../../shared/public-content/constants/public-content.types";
import { PUBLICATION_STATUS } from "../../shared/public-content/publication/publication-status";
import { Business } from "../business/business.model";
import { buildBusiness } from "../business/business.builder";
import { deleteBusiness } from "../business/business.service";
import businessRoutes from "../business/business.routes";
import { User } from "../users/user.model";
import { deleteAccountWithReferences } from "../users/account-deletion.service";
import { BusinessMenuAsset } from "./business-menu-asset.model";
import { reconcileMenuAssets } from "./business-menu-asset-cleanup";
import { BusinessMenu, BusinessOfferModeration, BusinessOfferReport, BusinessPromotion } from "./business-offer.model";
import { adminBusinessOffers, ownerBusinessOffers, publicBusinessOffers } from "./business-offer.routes";
import { enforceMenuBytes, readPublicPromotions, transitionOffer } from "./business-offer.service";

const app = express();
const grantSwitch = "BUSINESS_OFFER_DRAFT_ACCEPTANCE_ENABLED";
const grantValue = "BUSINESS_OFFER_DRAFT_ACCEPTANCE_GRANT";

afterEach(() => {
  delete process.env[grantSwitch];
  delete process.env[grantValue];
  jest.restoreAllMocks();
});
app.use("/business", ownerBusinessOffers);
app.use("/public/businesses", publicBusinessOffers);
app.use(express.json());
app.use("/business", businessRoutes);
app.use("/admin/businesses", authMiddleware, requireAdmin, adminBusinessOffers);
app.use(errorMiddleware);

const send = (method: string, url: string, token?: string, body?: unknown, headers: Record<string, string> = {}) =>
  new Promise<{ status: number; body: { code?: string; data?: Record<string, unknown> }; cache?: string }>((resolve, reject) => {
    const payload = body === undefined ? "" : JSON.stringify(body);
    const request = new http.IncomingMessage(new net.Socket());
    request.method = method;
    request.url = url;
    request.headers = { ...(token ? { authorization: "Bearer " + token } : {}), ...headers,
      ...(payload ? { "content-type": "application/json", "content-length": String(Buffer.byteLength(payload)) } : {}) };
    if (payload) request.push(payload);
    request.push(null);
    const response = new http.ServerResponse(request);
    let output = "";
    response.write = ((chunk: Buffer | string) => { output += chunk.toString(); return true; }) as typeof response.write;
    response.end = ((chunk?: Buffer | string) => {
      output += chunk?.toString() ?? "";
      resolve({ status: response.statusCode, body: JSON.parse(output), cache: response.getHeader("Cache-Control")?.toString() });
      return response;
    }) as typeof response.end;
    response.on("error", reject);
    app(request, response);
  });

let mongo: MongoMemoryReplSet;
let ownerId: string;
let owner: string;
let outsider: string;
let admin: string;
let businessId: string;
let menuPath: string;
let publicMenu: string;
let promotions: string;
const draft: BusinessMenuDraft = { sections: [], attachments: [{ id: "external", title: "Menu", kind: "external", url: "https://example.test/menu" }] };
const happyHour = { type: "happy_hour", title: "Happy Hour", schedule: { weekdays: ["sunday"], startLocal: "23:00", endLocal: "02:00" } };
const create = { "if-none-match": "*" };
const match = (revision: number) => ({ "if-match": '"' + revision + '"' });
const ownerMenu = (method: string, suffix = "", body?: unknown, headers?: Record<string, string>) =>
  send(method, menuPath + suffix, owner, body, headers);

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri(), { dbName: "veci_business_offers_e2e" });
  await Promise.all([BusinessMenu.init(), BusinessPromotion.init(), BusinessOfferModeration.init(), BusinessOfferReport.init(), Publication.init(), Business.init()]);
  async function account(name: string, role = "user") {
    const account = await User.create({ name, email: name + "@example.test", role, provider: "google", providerId: name });
    return { id: account.id as string, token: jwt.sign({ userId: account.id }, process.env.JWT_SECRET!, { algorithm: "HS256" }) };
  }
  const owning = await account("offerOwner");
  owner = owning.token;
  ownerId = owning.id;
  outsider = (await account("otherOfferUser")).token;
  admin = (await account("offerAdmin", "admin")).token;
}, 60000);

afterAll(async () => {
  delete process.env.BUSINESS_OFFERS_MANAGEMENT_ENABLED;
  delete process.env.BUSINESS_OFFERS_PUBLIC_ENABLED;
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  process.env.BUSINESS_OFFERS_MANAGEMENT_ENABLED = "true";
  process.env.BUSINESS_OFFERS_PUBLIC_ENABLED = "true";
  const business = buildBusiness({
    ownerId, slug: new mongoose.Types.ObjectId().toHexString(),
    data: CreateBusinessRequestSchema.parse({
      name: "Offer Café", category: "food", subCategory: "cafe",
      images: { profile: "https://example.test/cafe.jpg" },
      location: { address: "Street", cityId: "Berlin", country: "Germany", latitude: 52.5, longitude: 13.4 },
    }),
  });
  await business.save();
  businessId = business.id;
  menuPath = "/business/" + businessId + "/menu";
  publicMenu = "/public/businesses/" + businessId + "/menu";
  promotions = "/business/" + businessId + "/promotions";
});

it("scopes acceptance to one owned Business and private drafts, with audited expiry and kill switch", async () => {
  const audit = jest.spyOn(console, "info").mockImplementation(() => undefined);
  const capabilities = () => ownerMenu("GET", "/capabilities");
  const save = (headers: Record<string, string> = create) => ownerMenu("PUT", "", draft, headers);
  const path = "/business/" + businessId;
  await approveParent();
  expect((await save()).status).toBe(200);
  expect((await ownerMenu("POST", "/publish", undefined, match(1))).status).toBe(200);
  expect((await capabilities()).body.data).toMatchObject({ publishedRevision: 2, publication: true });
  delete process.env.BUSINESS_OFFERS_MANAGEMENT_ENABLED;
  delete process.env.BUSINESS_OFFERS_PUBLIC_ENABLED;
  const future = new Date(Date.now() + 60000).toISOString();
  process.env[grantValue] = ownerId + ":" + businessId + ":" + future;

  expect((await capabilities()).body.data).toMatchObject({ draftManagement: false, publication: false, assetManagement: false });
  expect((await save(match(2))).status).toBe(403);
  process.env[grantSwitch] = "true";
  expect((await save(match(2))).status).toBe(403);
  expect((await send("GET", path + "/menu/capabilities", outsider)).status).toBe(404);
  expect((await send("POST", promotions, outsider, happyHour, { "idempotency-key": "outsider-key" })).status).toBe(403);
  const otherBusiness = new mongoose.Types.ObjectId().toHexString();
  expect((await send("PUT", "/business/" + otherBusiness + "/menu", owner, draft, create)).status).toBe(403);
  expect((await ownerMenu("POST", "/publish", undefined, match(2))).status).toBe(403);
  expect((await send("GET", publicMenu)).body.code).toBe("BUSINESS_OFFER_DISABLED");
  await BusinessMenu.deleteOne({ businessId });
  expect((await capabilities()).body.data).toMatchObject({ draftManagement: true, publishedRevision: null });
  expect((await save()).status).toBe(200);
  expect((await save(match(1))).status).toBe(200);
  expect((await save(match(1))).status).toBe(412);
  const headers = { "idempotency-key": "acceptance-key" };
  const promo = await send("POST", promotions, owner, happyHour, headers);
  expect(promo.status).toBe(201);
  expect((await send("POST", promotions, owner, happyHour, headers)).body.data?.id).toBe(promo.body.data?.id);
  expect((await send("PUT", promotions + "/" + promo.body.data?.id, owner, happyHour, match(1))).status).toBe(200);
  expect((await send("GET", "/public/businesses/" + businessId + "/promotions")).body.code).toBe("BUSINESS_OFFER_DISABLED");
  process.env[grantValue] = ownerId + ":" + businessId + ":2020-01-01T00:00:00.000Z";
  expect((await save(match(2))).status).toBe(403);
  process.env[grantValue] = ownerId + ":" + businessId + ":malformed";
  expect((await save(match(2))).status).toBe(403);
  process.env[grantValue] = ownerId + ":" + businessId + ":" + future;
  delete process.env[grantSwitch];
  expect((await save(match(2))).status).toBe(403);
  process.env[grantSwitch] = "true";
  await Business.updateOne({ _id: businessId }, { $set: { owner: new mongoose.Types.ObjectId() } });
  expect((await save(match(2))).status).toBe(404);
  expect(audit).toHaveBeenCalledWith(expect.stringContaining('"outcome":"allowed"'));
  expect(audit).toHaveBeenCalledWith(expect.stringContaining('"outcome":"denied"'));
});

async function approveParent() {
  await Business.updateOne({ _id: businessId }, { $set: { "moderation.status": MODERATION_STATUS.APPROVED } });
  await Publication.create({ entityType: PUBLIC_CONTENT_TYPES.BUSINESS, entityId: businessId, slug: businessId,
    status: PUBLICATION_STATUS.PUBLISHED });
}

it("allows a pending owner's private draft, checks preconditions, and keeps strict legacy owner reads", async () => {
  expect((await send("PUT", menuPath, undefined, draft, create)).status).toBe(401);
  expect((await send("PUT", menuPath, outsider, draft, create)).status).toBe(404);
  expect((await ownerMenu("PUT", "", draft)).status).toBe(428);
  expect((await ownerMenu("PUT", "", draft, create)).body.data?.revision).toBe(1);
  expect((await ownerMenu("POST", "/publish", undefined, match(1))).status).toBe(403);
  expect((await send("GET", publicMenu)).status).toBe(404);
  const legacy = await send("GET", "/business/" + businessId, owner);
  expect(OwnerBusinessResponseSchema.safeParse(legacy.body).success).toBe(true);
  expect(legacy.body.data).not.toHaveProperty("promotions");
});

it("serializes concurrent first creation and rejects stale concurrent edits", async () => {
  const starts = await Promise.all([ownerMenu("PUT", "", draft, create), ownerMenu("PUT", "", draft, create)]);
  expect(starts.map(response => response.status).sort()).toEqual([200, 412]);
  expect(await BusinessMenu.countDocuments({ businessId })).toBe(1);
  const edits = await Promise.all([ownerMenu("PUT", "", draft, match(1)), ownerMenu("PUT", "", draft, match(1))]);
  expect(edits.map(response => response.status).sort()).toEqual([200, 412]);
});

it("keeps the public snapshot isolated from the draft and removes it when the parent loses visibility", async () => {
  await approveParent();
  await ownerMenu("PUT", "", draft, create);
  expect((await ownerMenu("POST", "/publish", undefined, match(1))).status).toBe(200);
  await ownerMenu("PUT", "", { sections: [], attachments: [] }, match(2));
  const rendered = await send("GET", publicMenu);
  expect(rendered.cache).toBe("no-store");
  expect(rendered.body.data).toMatchObject({ attachments: draft.attachments, revision: 2 });
  expect(rendered.body.data).not.toHaveProperty("draft");
  expect((await Publication.collection.findOne({ entityId: businessId }))?.__v).toBe(0);
  await Business.updateOne({ _id: businessId }, { $set: { status: "blocked" } });
  expect((await send("GET", publicMenu)).status).toBe(404);
  await Business.updateOne({ _id: businessId }, { $set: { status: "active", "moderation.status": MODERATION_STATUS.REJECTED } });
  expect((await send("GET", publicMenu)).status).toBe(404);
  await Business.updateOne({ _id: businessId }, { $set: { "moderation.status": MODERATION_STATUS.APPROVED, subCategory: "bakery" } });
  expect((await send("GET", publicMenu)).status).toBe(404);
  await Business.updateOne({ _id: businessId }, { $set: { subCategory: "cafe" } });
  await Publication.updateOne({ entityId: businessId }, { $set: { status: PUBLICATION_STATUS.PRIVATE } });
  expect((await send("GET", publicMenu)).status).toBe(404);
});

it("supports reporting and audited admin hide without allowing owner override", async () => {
  await approveParent();
  await ownerMenu("PUT", "", draft, create);
  await ownerMenu("POST", "/publish", undefined, match(1));
  const report = await send("POST", publicMenu + "/reports", outsider, { reason: "Inappropriate content" });
  expect(report.status).toBe(201);
  expect((await send("POST", publicMenu + "/reports", outsider, { reason: "Duplicate report" })).body.data).toEqual(report.body.data);
  const adminPath = "/admin/businesses/" + businessId + "/menu";
  expect((await send("POST", adminPath + "/hide", owner, { reason: "Review" }, match(2))).status).toBe(403);
  const replies = await Promise.all([ownerMenu("PUT", "", draft, match(2)),
    send("POST", adminPath + "/hide", admin, { reason: "Review" }, match(2))]);
  expect(replies.map(response => response.status).sort()).toEqual([200, 412]);
  const finalRevision = replies[1].status === 412 ? 4 : 3;
  if (replies[1].status === 412) {
    expect((await send("POST", adminPath + "/hide", admin, { reason: "Review" }, match(3))).status).toBe(200);
  }
  expect((await send("GET", publicMenu)).status).toBe(404);
  expect((await ownerMenu("POST", "/publish", undefined, match(finalRevision))).status).toBe(409);
  expect(await BusinessOfferModeration.countDocuments({ businessId })).toBe(1);
  expect((await send("GET", adminPath + "/moderation", admin)).body.data).toMatchObject({ hidden: true, reports: [{ reason: "Inappropriate content" }] });
  expect((await send("POST", adminPath + "/restore", admin, { reason: "Reviewed" }, match(finalRevision))).status).toBe(200);
  expect((await send("GET", publicMenu)).status).toBe(404);
});

it("handles publish versus deletion and records retention without exposing deleted Business content", async () => {
  await approveParent();
  await ownerMenu("PUT", "", draft, create);
  const results = await Promise.allSettled([
    transitionOffer({ businessId, kind: "menu" }, ownerId, 1, "publish"),
    deleteBusiness(businessId, ownerId),
  ]);
  expect(results[1].status).toBe("fulfilled");
  expect((await send("GET", publicMenu)).status).toBe(404);
  expect(await BusinessMenu.findOne({ businessId }).lean()).toMatchObject({ state: "removed", removedUntil: expect.any(Date) });
});

it("keeps recovery private, rejects expired recovery, and installs the TTL index", async () => {
  await approveParent();
  await ownerMenu("PUT", "", draft, create);
  await ownerMenu("POST", "/publish", undefined, match(1));
  await ownerMenu("DELETE", "", undefined, match(2));
  expect((await ownerMenu("POST", "/recover", undefined, match(3))).body.data?.state).toBe("draft");
  expect((await send("GET", publicMenu)).status).toBe(404);
  await ownerMenu("DELETE", "", undefined, match(4));
  await BusinessMenu.updateOne({ businessId }, { $set: { removedUntil: new Date(0) } });
  expect((await ownerMenu("POST", "/recover", undefined, match(5))).status).toBe(404);
  expect(await BusinessMenu.collection.indexes()).toEqual(expect.arrayContaining([expect.objectContaining({ expireAfterSeconds: 0 })]));
});

it("deduplicates promotion creation and derives overlapping and paused availability", async () => {
  await approveParent();
  const post = (key: string, body = happyHour) => send("POST", promotions, owner, body, { "idempotency-key": key });
  const first = await post("promotion-first");
  expect(first.status).toBe(201);
  expect((await post("promotion-first")).body.data?.id).toBe(first.body.data?.id);
  expect((await post("promotion-first", { ...happyHour, title: "Other" })).status).toBe(409);
  const second = await post("promotion-second");
  for (const id of [first.body.data?.id, second.body.data?.id]) {
    expect((await send("POST", promotions + "/" + id + "/publish", owner, undefined, match(1))).status).toBe(200);
  }
  const time = new Date("2026-01-05T00:00:00Z");
  expect(await readPublicPromotions(businessId, time)).toHaveLength(2);
  const path = promotions + "/" + first.body.data?.id;
  expect((await send("POST", path + "/pause", owner, undefined, match(2))).status).toBe(200);
  expect(await readPublicPromotions(businessId, time)).toHaveLength(1);
  expect((await send("POST", path + "/resume", owner, undefined, match(3))).status).toBe(200);
  expect(await readPublicPromotions(businessId, time)).toHaveLength(2);
  const wrongBusiness = new mongoose.Types.ObjectId().toHexString();
  expect((await send("GET", "/business/" + wrongBusiness + "/promotions/" + first.body.data?.id, owner)).status).toBe(404);
});

it("defaults controls to disabled, preserves withdrawal, and fails closed on private assets", async () => {
  await approveParent();
  expect((await ownerMenu("POST", "/assets", {})).status).toBe(403);
  const asset = new mongoose.Types.ObjectId().toHexString();
  expect((await ownerMenu("PUT", "", { sections: [], attachments: [{ id: "pdf", kind: "pdf", title: "PDF", assetId: asset }] }, create)).body.code)
    .toBe("BUSINESS_MENU_ASSETS_DISABLED");
  await ownerMenu("PUT", "", draft, create);
  await ownerMenu("POST", "/publish", undefined, match(1));
  delete process.env.BUSINESS_OFFERS_MANAGEMENT_ENABLED;
  delete process.env.BUSINESS_OFFERS_PUBLIC_ENABLED;
  expect((await send("GET", publicMenu)).status).toBe(403);
  expect((await ownerMenu("PUT", "", draft, match(2))).status).toBe(403);
  expect((await ownerMenu("POST", "/withdraw", undefined, match(2))).status).toBe(200);
});

it("measures maximum item count in BSON and rejects oversized combined snapshots", () => {
  const snapshot = (character: string) => ({ sections: [{ id: "s", name: "Menu", items: Array.from({ length: 200 }, (_, index) =>
    ({ id: "i" + index, name: "Drink", description: character.repeat(500), price: { minorUnits: 0, currency: "EUR" }, availability: "available" })) }], attachments: [] });
  const ascii = snapshot("x");
  expect(mongoose.mongo.BSON.calculateObjectSize({ draft: ascii, published: { content: ascii } })).toBeGreaterThan(200_000);
  expect(() => enforceMenuBytes({ draft: ascii, published: { content: ascii } })).not.toThrow();
  const unicode = snapshot("界");
  expect(() => enforceMenuBytes({ draft: unicode, published: { content: unicode } })).toThrow("Resource limit exceeded");
});


it("validates the trusted timezone, expiry, and current owner on the real persistence path", async () => {
  await approveParent();
  const post = await send("POST", promotions, owner, {
    ...happyHour, schedule: { ...happyHour.schedule, validThrough: "2026-01-04" },
  }, { "idempotency-key": "promotion-expired" });
  expect(post.status).toBe(201);
  const path = promotions + "/" + post.body.data?.id;
  await Business.updateOne({ _id: businessId }, { $set: { "location.country": "United States" } });
  expect((await send("POST", path + "/publish", owner, undefined, match(1))).body.code).toBe("BUSINESS_PROMOTION_TIMEZONE_UNKNOWN");
  await Business.updateOne({ _id: businessId }, { $set: { "location.country": "Germany" } });
  expect((await send("POST", path + "/publish", owner, undefined, match(1))).status).toBe(200);
  expect(await readPublicPromotions(businessId, new Date("2026-01-05T00:59:59Z"))).toHaveLength(1);
  expect(await readPublicPromotions(businessId, new Date("2026-01-05T01:00:00Z"))).toEqual([]);
  const other = await User.findOne({ email: "otherOfferUser@example.test".toLowerCase() });
  await Business.updateOne({ _id: businessId }, { $set: { owner: other!._id } });
  expect((await send("PUT", path, owner, happyHour, match(2))).status).toBe(404);
  expect((await send("GET", path, outsider)).status).toBe(200);
});

it("persists and publishes 200 items and confirms the scoped query indexes", async () => {
  await approveParent();
  const items = Array.from({ length: 200 }, (_, index) => ({
    id: "item-" + index, name: "Product", description: "x".repeat(500),
    price: { minorUnits: 0, currency: "EUR" }, availability: "available",
  }));
  expect((await ownerMenu("PUT", "", { sections: [{ id: "main", name: "Menu", items }], attachments: [] }, create)).status).toBe(200);
  expect((await ownerMenu("POST", "/publish", undefined, match(1))).status).toBe(200);
  const stored = await BusinessMenu.findOne({ businessId }).lean();
  const bytes = mongoose.mongo.BSON.calculateObjectSize(stored!);
  expect(bytes).toBeGreaterThan(200_000);
  expect(bytes).toBeLessThan(512 * 1024);
  const parent = new mongoose.Types.ObjectId(businessId);
  const menuPlan = await BusinessMenu.collection.find({ businessId: parent }).limit(1).explain("queryPlanner");
  const promotionPlan = await BusinessPromotion.collection.find({ businessId: parent, state: "published", hidden: false })
    .sort({ _id: 1 }).limit(30).hint({ businessId: 1, state: 1, _id: 1 }).explain("queryPlanner");
  expect(JSON.stringify(menuPlan.queryPlanner.winningPlan)).toContain("businessId_1");
  expect(JSON.stringify(promotionPlan.queryPlanner.winningPlan)).toContain("businessId_1_state_1__id_1");
});

it("keeps configured asset requests unavailable in the absence of an accepted provider", async () => {
  process.env.BUSINESS_MENU_ASSETS_ENABLED = "true";
  try {
    expect((await ownerMenu("POST", "/assets", {})).status).toBe(503);
    expect((await ownerMenu("GET", "/assets/" + new mongoose.Types.ObjectId().toHexString() + "/preview")).status).toBe(503);
  } finally {
    delete process.env.BUSINESS_MENU_ASSETS_ENABLED;
  }
});


it("retains assets referenced by either snapshot and retries orphan cleanup through an isolated adapter", async () => {
  const now = new Date("2026-02-01T10:00:00Z");
  const asset = (providerId: string) => BusinessMenuAsset.create({
    businessId, uploaderId: ownerId, provider: "cloudinary", providerId, resourceType: "image",
    detectedMediaType: "image/png", bytes: 42, validationState: "verified", referenceState: "staged", retainUntil: now,
  });
  const retained = await asset("fixture-retained");
  const orphan = await asset("fixture-orphan");
  await approveParent();
  await ownerMenu("PUT", "", draft, create);
  await ownerMenu("POST", "/publish", undefined, match(1));
  // Simulate an accepted provider snapshot in the isolated database, never through an enabled asset route.
  const attachment = { id: "image", title: "Image", kind: "image", assetId: retained.id };
  await BusinessMenu.updateOne({ businessId }, { $set: { "published.content.attachments": [attachment] } });
  expect((await send("GET", publicMenu)).status).toBe(404);
  const remove = jest.fn<Promise<void>, [string, "image" | "raw"]>()
    .mockRejectedValueOnce(new Error("Fixture delivery failure")).mockResolvedValue(undefined);
  expect(await reconcileMenuAssets(remove, now)).toEqual({ removed: 0, retried: 1, retained: 1 });
  expect(remove).toHaveBeenCalledWith("fixture-orphan", "image");
  await BusinessMenu.updateOne({ businessId }, { $set: { "draft.attachments": [attachment] }, $unset: { published: 1 } });
  const later = new Date(now.getTime() + 3600001);
  expect(await reconcileMenuAssets(remove, later)).toEqual({ removed: 1, retried: 0, retained: 1 });
  expect(await BusinessMenuAsset.exists({ _id: orphan._id })).toBeNull();
  expect(await BusinessMenuAsset.exists({ _id: retained._id })).not.toBeNull();
  expect(remove).not.toHaveBeenCalledWith("fixture-retained", "image");
});

it("removes a deleted account's menu report without changing the Business offer", async () => {
  await approveParent();
  await ownerMenu("PUT", "", draft, create);
  await ownerMenu("POST", "/publish", undefined, match(1));
  const reporter = await User.create({ name: "Privacy fixture", email: "privacy-offers@example.test",
    provider: "google", providerId: "privacy-offers" });
  const auth = jwt.sign({ userId: reporter.id }, process.env.JWT_SECRET!, { algorithm: "HS256" });
  expect((await send("POST", publicMenu + "/reports", auth, { reason: "Isolated fixture report" })).status).toBe(201);
  expect(await BusinessOfferReport.countDocuments({ reporterId: reporter._id })).toBe(1);
  await deleteAccountWithReferences(reporter.id);
  expect(await BusinessOfferReport.countDocuments({ reporterId: reporter._id })).toBe(0);
  expect((await send("GET", publicMenu)).body.data).toMatchObject({ revision: 2, attachments: draft.attachments });
});


it("lists retained promotions by Business for admins even with offer flags disabled", async () => {
  const path = "/admin/businesses/" + businessId + "/promotions";
  expect((await send("GET", path)).status).toBe(401);
  expect((await send("GET", path, owner)).status).toBe(403);
  expect((await send("GET", "/admin/businesses/invalid/promotions", admin)).status).toBe(400);
  expect((await send("GET", path + "?cursor=invalid", admin)).status).toBe(400);
  const scope = new mongoose.Types.ObjectId(businessId);
  const actor = new mongoose.Types.ObjectId(ownerId);
  const rows = await BusinessPromotion.create(Array.from({ length: 22 }, (_, index) => ({
    businessId: scope, draft: { ...happyHour, title: "Offer " + index }, revision: 1,
    state: ["draft", "published", "paused", "withdrawn", "removed"][index % 5],
    hidden: index === 3, createdBy: actor, updatedBy: actor,
  })));
  await BusinessPromotion.create({ businessId: new mongoose.Types.ObjectId(), draft: happyHour,
    revision: 1, state: "draft", hidden: false, createdBy: actor, updatedBy: actor });
  await BusinessPromotion.updateOne({ _id: rows[4]._id }, { $set: { removedUntil: new Date(0) } });
  await BusinessOfferReport.create([
    { businessId: scope, resourceId: rows[3]._id, reporterId: actor, kind: "promotion", reason: "First report" },
    { businessId: scope, resourceId: rows[3]._id, reporterId: new mongoose.Types.ObjectId(), kind: "promotion", reason: "Second report" },
    { businessId: new mongoose.Types.ObjectId(), resourceId: rows[3]._id, reporterId: actor, kind: "promotion", reason: "Outside scope" },
  ]);
  delete process.env.BUSINESS_OFFERS_MANAGEMENT_ENABLED;
  delete process.env.BUSINESS_OFFERS_PUBLIC_ENABLED;
  const first = await send("GET", path, admin);
  expect(first.status).toBe(200);
  expect(first.cache).toBe("no-store");
  const page = BusinessOfferAdminPromotionListResponseSchema.parse(first.body).data;
  expect(page.items).toHaveLength(20);
  expect(page.items.find(item => item.id === rows[3].id)).toMatchObject({
    title: "Offer 3", state: "withdrawn", hidden: true, reportCount: 2,
  });
  const second = BusinessOfferAdminPromotionListResponseSchema.parse(
    (await send("GET", path + "?cursor=" + page.nextCursor, admin)).body,
  ).data;
  const ids = [...page.items, ...second.items].map(item => item.id);
  expect(ids).toEqual(rows.filter((_, index) => index !== 4).map(row => row.id).sort());
  expect(second.nextCursor).toBeUndefined();
  expect((await send("GET", "/public/businesses/" + businessId + "/promotions")).status).toBe(403);
});
