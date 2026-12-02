import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import app from "../../app";
import { User } from "../users/user.model";
import { Freelancer } from "./freelancer.model";
import { Business } from "../business/business.model";
import { Community } from "../community/community.models";
import { Publication } from "../../shared/public-content/publication/publication.model";

jest.setTimeout(120_000);
type ApiResponse = { success?: boolean; data?: any; code?: string; message?: string };
type TestUser = { id: string; token: string };
let replSet: MongoMemoryReplSet;
let server: Server;
let base = "";
const request = async (method: string, path: string, token?: string, body?: unknown) => {
  const response = await fetch(`${base}${path}`, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { "content-type": "application/json" } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const responseText = await response.text();
  return { status: response.status, cacheControl: response.headers.get("cache-control"), body: responseText ? JSON.parse(responseText) as ApiResponse : {} as ApiResponse };
};
const makeUser = async (role: "user" | "admin" = "user"): Promise<TestUser> => {
  const id = new mongoose.Types.ObjectId().toString();
  const user = await User.create({ name: "Freelancer Test", email: `${id}@example.test`, provider: "google", providerId: id, role });
  return { id: String(user._id), token: jwt.sign({ userId: String(user._id) }, process.env.JWT_SECRET!, { algorithm: "HS256" }) };
};
const payload = (suffix: string) => ({
  displayName: `Freelancer ${suffix}`, headline: "Independent bicycle mechanic", description: "Mobile bicycle repairs by appointment.",
  category: "repair", services: ["Bicycle repair"], cityId: "cologne", country: "Germany", serviceModes: ["mobile"],
  images: { profile: "https://images.example.test/profile.jpg" }, contact: { email: "public@example.test" },
});
const createAndApprove = async (suffix: string, owner: TestUser, admin: TestUser) => {
  const create = await request("POST", "/freelancers", owner.token, payload(suffix));
  expect(create.status).toBe(201);
  const created = create.body.data;
  const approval = await request("POST", `/admin/freelancers/${created.id}/approve`, admin.token);
  expect(approval.status).toBe(200);
  const publication = await Publication.findOne({ entityType: "FREELANCER", entityId: created.id });
  expect(publication).not.toBeNull();
  return { created, publication: publication! };
};

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri(), { dbName: "veci_freelancer_e2e" });
  await Promise.all([User.init(), Freelancer.init(), Business.init(), Community.init(), Publication.init()]);
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
});
afterAll(async () => {
  if (server?.listening) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  await mongoose.disconnect();
  await replSet?.stop();
});
beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Freelancer.deleteMany({}), Business.deleteMany({}), Community.deleteMany({}), Publication.deleteMany({})]);
});

describe("Freelancer HTTP and MongoDB replica-set integration", () => {
  it("keeps an approved profile public after a headline edit and preserves its publication identity", async () => {
    const owner = await makeUser();
    const other = await makeUser();
    const admin = await makeUser("admin");
    const create = await request("POST", "/freelancers", owner.token, payload("E2E"));
    expect(create.status).toBe(201);
    const created = create.body.data;
    expect(created.moderationStatus).toBe("pending");
    expect(await Freelancer.countDocuments({ _id: created.id, ownerId: owner.id })).toBe(1);
    expect(created).not.toHaveProperty("passwordHash");
    expect((await request("GET", "/freelancers/" + created.id, other.token)).status).toBe(403);
    expect((await request("GET", "/freelancers/" + created.id, owner.token)).status).toBe(200);
    expect((await request("GET", `/public/content/${created.slug}`)).status).toBe(404);

    const approvalByOwner = await request("POST", `/admin/freelancers/${created.id}/approve`, owner.token);
    expect(approvalByOwner.status).toBe(403);
    expect((await request("POST", `/admin/freelancers/${created.id}/approve`, admin.token)).status).toBe(200);
    const publicContent = await request("GET", `/public/content/${created.slug}`);
    expect(publicContent.status).toBe(200);
    expect(publicContent.cacheControl).toBe("no-store");
    expect(publicContent.body.data.entity).toMatchObject({ id: created.id, category: "repair" });
    expect(publicContent.body.data.entity).not.toHaveProperty("ownerId");
    expect(publicContent.body.data.entity.contact.email).toBe("public@example.test");
    const feed = await request("GET", "/discover?type=freelancers&city=cologne");
    expect(feed.status).toBe(200);
    expect(feed.body.data.recommended.some((item: { id: string }) => item.id === created.id)).toBe(true);
    const mixedFeed = await request("GET", "/discover?type=all&search=Freelancer");
    expect(mixedFeed.body.data.recommended.some((item: { id: string }) => item.id === created.id)).toBe(true);

    const publicationBefore = await Publication.findOne({ entityId: created.id, entityType: "FREELANCER" });
    expect(publicationBefore).not.toBeNull();
    const moderationBefore = await Freelancer.findById(created.id);
    const update = await request("PATCH", `/freelancers/${created.id}`, owner.token, { headline: "Updated mechanic" });
    expect(update.status).toBe(200);
    expect(update.body.data.moderationStatus).toBe("approved");

    const publicAfter = await request("GET", `/public/content/${created.slug}`);
    expect(publicAfter.status).toBe(200);
    expect(publicAfter.body.data.entity.headline).toBe("Updated mechanic");
    const feedAfter = await request("GET", "/discover?type=freelancers&city=cologne");
    expect(feedAfter.body.data.recommended.some((item: { id: string }) => item.id === created.id)).toBe(true);

    const publicationAfter = await Publication.findOne({ entityId: created.id, entityType: "FREELANCER" });
    expect(publicationAfter?._id.toString()).toBe(publicationBefore!._id.toString());
    expect(publicationAfter?.slug).toBe(publicationBefore!.slug);
    expect(publicationAfter?.publishedAt?.toISOString()).toBe(publicationBefore!.publishedAt?.toISOString());
    expect(publicationAfter?.seoTitle).toBe("Updated mechanic");
    const freelancerAfter = await Freelancer.findById(created.id);
    expect(freelancerAfter?.moderation.reviewedBy?.toString()).toBe(admin.id);
    expect(freelancerAfter?.moderation.reviewedAt?.toISOString()).toBe(moderationBefore?.moderation.reviewedAt?.toISOString());
  });

  it("publishes edited profile fields and retains Discovery visibility under the updated city", async () => {
    const owner = await makeUser();
    const admin = await makeUser("admin");
    const { created } = await createAndApprove("Fields", owner, admin);
    const updatedFields = {
      headline: "Munich bicycle specialist",
      description: "Updated mobile and workshop bicycle repairs.",
      services: ["Custom bicycle repair", "Bike fitting"],
      cityId: "munich",
      images: { profile: "https://images.example.test/munich-profile.jpg", gallery: ["https://images.example.test/workshop.jpg"] },
      contact: { email: "updated@example.test", website: "https://example.test/services" },
    };

    const update = await request("PATCH", `/freelancers/${created.id}`, owner.token, updatedFields);
    expect(update.status).toBe(200);
    expect(update.body.data.moderationStatus).toBe("approved");
    const publicResponse = await request("GET", `/public/content/${created.slug}`);
    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.data.entity).toMatchObject({
      headline: updatedFields.headline,
      description: updatedFields.description,
      services: updatedFields.services,
      cityId: "munich",
      images: updatedFields.images,
      contact: updatedFields.contact,
    });
    expect((await Publication.findOne({ entityId: created.id, entityType: "FREELANCER" }))?.seoDescription).toBe(updatedFields.description);
    const filteredFeed = await request("GET", "/discover?type=freelancers&city=munich");
    expect(filteredFeed.body.data.recommended.some((item: { id: string }) => item.id === created.id)).toBe(true);
  });

  it("keeps pending profiles private when their owner edits them", async () => {
    const owner = await makeUser();
    const create = await request("POST", "/freelancers", owner.token, payload("Pending"));
    const created = create.body.data;
    const update = await request("PATCH", `/freelancers/${created.id}`, owner.token, { headline: "Pending update" });
    expect(update.status).toBe(200);
    expect(update.body.data.moderationStatus).toBe("pending");
    expect((await request("GET", `/public/content/${created.slug}`)).status).toBe(404);
    const feed = await request("GET", "/discover?type=freelancers&city=cologne");
    expect(feed.body.data.recommended.some((item: { id: string }) => item.id === created.id)).toBe(false);
  });

  it("returns rejected profiles to pending review after correction", async () => {
    const owner = await makeUser();
    const admin = await makeUser("admin");
    const create = await request("POST", "/freelancers", owner.token, payload("Rejected"));
    const created = create.body.data;
    expect((await request("POST", `/admin/freelancers/${created.id}/reject`, admin.token, { reason: "Please correct the description" })).status).toBe(200);
    expect((await request("GET", `/public/content/${created.slug}`)).status).toBe(404);

    const update = await request("PATCH", `/freelancers/${created.id}`, owner.token, { description: "Corrected description with sufficient detail." });
    expect(update.status).toBe(200);
    expect(update.body.data.moderationStatus).toBe("pending");
    expect(update.body.data).not.toHaveProperty("moderationReason");
    expect((await Freelancer.findById(created.id))?.moderation.reviewedBy).toBeUndefined();
    expect((await Freelancer.findById(created.id))?.moderation.reviewedAt).toBeUndefined();
    expect((await Freelancer.findById(created.id))?.moderation.rejectionReason).toBeUndefined();
    expect((await Freelancer.findById(created.id))?.moderation.rejectionComment).toBeUndefined();
    expect((await request("GET", `/public/content/${created.slug}`)).status).toBe(404);
    expect((await request("POST", `/admin/freelancers/${created.id}/approve`, admin.token)).status).toBe(200);
    expect((await request("GET", `/public/content/${created.slug}`)).status).toBe(200);
  });

  it("blocks owner edits and public access for blocked profiles; only Admin can restore", async () => {
    const owner = await makeUser();
    const admin = await makeUser("admin");
    const { created } = await createAndApprove("Blocked", owner, admin);
    const publicationBeforeBlock = await Publication.findOne({ entityId: created.id, entityType: "FREELANCER" });
    expect((await request("POST", `/admin/freelancers/${created.id}/block`, admin.token)).status).toBe(200);
    expect((await request("PATCH", `/freelancers/${created.id}`, owner.token, { headline: "Blocked edit" })).status).toBe(403);
    expect((await request("GET", `/public/content/${created.slug}`)).status).toBe(404);
    expect((await request("POST", `/admin/freelancers/${created.id}/restore`, owner.token)).status).toBe(403);
    expect((await request("POST", `/admin/freelancers/${created.id}/restore`, admin.token)).status).toBe(200);
    expect((await request("GET", `/public/content/${created.slug}`)).status).toBe(200);
    const publicationAfterRestore = await Publication.findOne({ entityId: created.id, entityType: "FREELANCER" });
    expect(publicationAfterRestore?._id.toString()).toBe(publicationBeforeBlock!._id.toString());
    expect(publicationAfterRestore?.publishedAt?.toISOString()).toBe(publicationBeforeBlock!.publishedAt?.toISOString());
  });

  it("rejects updates from users who do not own the profile", async () => {
    const owner = await makeUser();
    const other = await makeUser();
    const create = await request("POST", "/freelancers", owner.token, payload("Ownership"));
    expect((await request("PATCH", `/freelancers/${create.body.data.id}`, other.token, { headline: "Unauthorized" })).status).toBe(403);
    expect((await Freelancer.findById(create.body.data.id))?.headline).toBe("Independent bicycle mechanic");
  });

  it("does not require repeated approval or create duplicate publications across repeated edits", async () => {
    const owner = await makeUser();
    const admin = await makeUser("admin");
    const { created, publication } = await createAndApprove("Repeated edits", owner, admin);
    for (const [headline, displayName] of [["Mechanic update one", "Freelancer changed one"], ["Mechanic update two", "Freelancer changed two"]]) {
      const update = await request("PATCH", `/freelancers/${created.id}`, owner.token, { headline, displayName });
      expect(update.status).toBe(200);
      expect(update.body.data.moderationStatus).toBe("approved");
      expect(update.body.data.slug).toBe(created.slug);
    }
    const publications = await Publication.find({ entityId: created.id, entityType: "FREELANCER" });
    expect(publications).toHaveLength(1);
    expect(publications[0]._id.toString()).toBe(publication._id.toString());
    expect(publications[0].slug).toBe(created.slug);
    expect((await request("GET", `/public/content/${created.slug}`)).status).toBe(200);
  });

  it("enforces the Freelancer quota atomically for concurrent requests", async () => {
    const owner = await makeUser();
    const results = await Promise.all([
      request("POST", "/freelancers", owner.token, payload("Concurrent A")),
      request("POST", "/freelancers", owner.token, payload("Concurrent B")),
    ]);
    expect(results.map((item) => item.status).sort()).toEqual([201, 409]);
    expect(await Freelancer.countDocuments({ ownerId: owner.id })).toBe(1);
    expect(results.find((item) => item.status === 409)?.body.code).toBe("RESOURCE_LIMIT_REACHED");
  });

  it("rejects invalid payloads and keeps account registration email private", async () => {
    const owner = await makeUser();
    const invalid = await request("POST", "/freelancers", owner.token, { ...payload("Invalid"), ownerId: "forged" });
    expect(invalid.status).toBe(400);
    const created = await request("POST", "/freelancers", owner.token, payload("Privacy"));
    expect(created.body.data.contact.email).toBe("public@example.test");
    expect(created.body.data).not.toHaveProperty("accountEmail");
  });

  it("deletes an owner's pending profile and releases the FREE Freelancer slot", async () => {
    const owner = await makeUser();
    const created = await request("POST", "/freelancers", owner.token, payload("Delete pending"));
    expect(created.status).toBe(201);
    expect(created.body!.data.moderationStatus).toBe("pending");

    const deleted = await request("DELETE", `/freelancers/${created.body!.data.id}`, owner.token);
    expect(deleted.status).toBe(204);
    expect(deleted.body).toEqual({});
    expect(await Freelancer.countDocuments({ ownerId: owner.id })).toBe(0);
    expect((await request("GET", `/freelancers/${created.body!.data.id}`, owner.token)).status).toBe(404);

    const replacement = await request("POST", "/freelancers", owner.token, payload("Delete replacement"));
    expect(replacement.status).toBe(201);
    expect(await Freelancer.countDocuments({ ownerId: owner.id })).toBe(1);
  });

  it("deletes an approved profile and publication so public detail and Discovery stop returning it", async () => {
    const owner = await makeUser();
    const admin = await makeUser("admin");
    const { created, publication } = await createAndApprove("Delete approved", owner, admin);
    const unrelatedPublicationId = new mongoose.Types.ObjectId().toString();
    const unrelatedPublication = await Publication.create({
      entityType: "BUSINESS",
      entityId: unrelatedPublicationId,
      status: "PUBLISHED",
      slug: `unrelated-business-${unrelatedPublicationId}`,
    });
    expect((await request("GET", `/public/content/${publication.slug}`)).status).toBe(200);
    expect((await request("GET", "/discover?type=freelancers")).body!.data.recommended.some((item: { id: string }) => item.id === created.id)).toBe(true);

    const deleted = await request("DELETE", `/freelancers/${created.id}`, owner.token);
    expect(deleted.status).toBe(204);
    expect(await Freelancer.findById(created.id)).toBeNull();
    expect(await Publication.findOne({ entityType: "FREELANCER", entityId: created.id })).toBeNull();
    expect(await Publication.findById(unrelatedPublication._id)).not.toBeNull();
    expect((await request("GET", `/public/content/${publication.slug}`)).status).toBe(404);
    expect((await request("GET", `/public/content/${publication.slug}`)).cacheControl).toBe("no-store");
    expect((await request("GET", `/freelancers/slug/${publication.slug}`)).status).toBe(404);
    expect((await request("GET", `/freelancers/slug/${publication.slug}`)).cacheControl).toBe("no-store");
    const directDiscovery = await request("GET", "/freelancers");
    expect(directDiscovery.cacheControl).toBe("no-store");
    expect(directDiscovery.body!.data.items.some((item: { id: string }) => item.id === created.id)).toBe(false);
    expect((await request("GET", "/discover?type=freelancers")).body!.data.recommended.some((item: { id: string }) => item.id === created.id)).toBe(false);
    expect((await request("GET", "/discover?type=freelancers")).cacheControl).toBe("no-store");
  });

  it("allows owner deletion of rejected and blocked profiles", async () => {
    const owner = await makeUser();
    const admin = await makeUser("admin");
    const rejected = await request("POST", "/freelancers", owner.token, payload("Delete rejected"));
    expect((await request("POST", `/admin/freelancers/${rejected.body!.data.id}/reject`, admin.token, { reason: "Please improve this profile" })).status).toBe(200);
    expect((await request("DELETE", `/freelancers/${rejected.body!.data.id}`, owner.token)).status).toBe(204);

    const approved = await request("POST", "/freelancers", owner.token, payload("Delete blocked"));
    expect((await request("POST", `/admin/freelancers/${approved.body!.data.id}/approve`, admin.token)).status).toBe(200);
    expect((await request("POST", `/admin/freelancers/${approved.body!.data.id}/block`, admin.token)).status).toBe(200);
    expect((await request("DELETE", `/freelancers/${approved.body!.data.id}`, owner.token)).status).toBe(204);
    expect(await Publication.findOne({ entityType: "FREELANCER", entityId: approved.body!.data.id })).toBeNull();
  });

  it("requires authentication, enforces ownership, validates IDs, and returns 404 for missing profiles", async () => {
    const owner = await makeUser();
    const other = await makeUser();
    const created = await request("POST", "/freelancers", owner.token, payload("Delete access"));
    const id = created.body!.data.id as string;

    expect((await request("DELETE", `/freelancers/${id}`)).status).toBe(401);
    expect((await request("DELETE", `/freelancers/${id}`, other.token)).status).toBe(403);
    expect((await request("GET", `/freelancers/${id}`, owner.token)).status).toBe(200);
    expect((await request("DELETE", "/freelancers/not-an-object-id", owner.token)).status).toBe(400);
    expect((await request("DELETE", `/freelancers/${new mongoose.Types.ObjectId()}`, owner.token)).status).toBe(404);
    expect(await Freelancer.findById(id)).not.toBeNull();
  });

  it("rolls back both profile and publication when publication deletion fails", async () => {
    const owner = await makeUser();
    const admin = await makeUser("admin");
    const { created, publication } = await createAndApprove("Delete rollback", owner, admin);
    const deletePublication = jest.spyOn(Publication, "deleteOne").mockRejectedValueOnce(new Error("synthetic publication delete failure"));
    let response: Awaited<ReturnType<typeof request>>;
    try {
      response = await request("DELETE", `/freelancers/${created.id}`, owner.token);
    } finally {
      deletePublication.mockRestore();
    }

    expect(response!.status).toBe(500);
    expect(await Freelancer.findById(created.id)).not.toBeNull();
    expect(await Publication.findById(publication._id)).not.toBeNull();
    expect((await User.findById(owner.id).select("+resourceQuotaLockVersion"))?.resourceQuotaLockVersion).toBe(1);
  });

  it("serializes concurrent deletion and creation without exceeding the Freelancer quota", async () => {
    const owner = await makeUser();
    const existing = await request("POST", "/freelancers", owner.token, payload("Delete concurrent"));
    const [deleted, created] = await Promise.all([
      request("DELETE", `/freelancers/${existing.body!.data.id}`, owner.token),
      request("POST", "/freelancers", owner.token, payload("Create concurrent")),
    ]);

    expect(deleted.status).toBe(204);
    expect([201, 409]).toContain(created.status);
    expect(await Freelancer.countDocuments({ ownerId: owner.id })).toBeLessThanOrEqual(1);
    if (created.status === 409) {
      expect(created.body!.code).toBe("RESOURCE_LIMIT_REACHED");
      expect((await request("POST", "/freelancers", owner.token, payload("Create after delete"))).status).toBe(201);
    }
  });

  it("deletes only Freelancer data and leaves Business and Community quota records intact", async () => {
    const owner = await makeUser();
    const ownerObjectId = new mongoose.Types.ObjectId(owner.id);
    const created = await request("POST", "/freelancers", owner.token, payload("Delete cross quota"));
    const business = await Business.create({
      name: "Retained Business", slug: `retained-business-${new mongoose.Types.ObjectId()}`, category: "food", owner: ownerObjectId,
      images: { profile: "https://example.test/business.jpg", gallery: [] }, location: { cityId: "cologne" },
    });
    const community = await Community.create({
      name: "Retained Community", slug: `retained-community-${new mongoose.Types.ObjectId()}`, cityId: "cologne", country: "Germany",
      owner: ownerObjectId, membershipPolicy: "open", memberCount: 1,
    });

    expect((await request("DELETE", `/freelancers/${created.body!.data.id}`, owner.token)).status).toBe(204);
    expect(await Business.countDocuments({ _id: business._id, owner: ownerObjectId })).toBe(1);
    expect(await Community.countDocuments({ _id: community._id, owner: ownerObjectId })).toBe(1);
    expect(await Freelancer.countDocuments({ ownerId: ownerObjectId })).toBe(0);
    expect(await Business.countDocuments({ owner: ownerObjectId })).toBe(1);
    expect(await Community.countDocuments({ owner: ownerObjectId })).toBe(1);
  });
});
