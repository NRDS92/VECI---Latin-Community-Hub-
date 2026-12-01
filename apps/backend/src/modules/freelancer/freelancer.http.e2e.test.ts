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
  return { status: response.status, body: await response.json() as ApiResponse };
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
  it("persists privately, enforces owner access, publishes after Admin approval, and enters Discovery", async () => {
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
    expect(publicContent.body.data.entity).toMatchObject({ id: created.id, category: "repair" });
    expect(publicContent.body.data.entity).not.toHaveProperty("ownerId");
    expect(publicContent.body.data.entity.contact.email).toBe("public@example.test");
    const feed = await request("GET", "/discover?type=freelancers&city=cologne");
    expect(feed.status).toBe(200);
    expect(feed.body.data.recommended.some((item: { id: string }) => item.id === created.id)).toBe(true);
    const mixedFeed = await request("GET", "/discover?type=all&search=Freelancer");
    expect(mixedFeed.body.data.recommended.some((item: { id: string }) => item.id === created.id)).toBe(true);

    const update = await request("PATCH", `/freelancers/${created.id}`, owner.token, { headline: "Updated mechanic" });
    expect(update.status).toBe(200);
    expect(update.body.data.moderationStatus).toBe("pending");
    expect((await request("GET", `/public/content/${created.slug}`)).status).toBe(404);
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
});
