import express from "express";
import http from "node:http";
import net from "node:net";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { CreateBusinessRequestSchema, OwnerBusinessResponseSchema } from "@ndrs92/contracts";
import { errorMiddleware } from "../../middleware/error.middleware";
import { User } from "../users/user.model";
import businessRoutes from "./business.routes";
import { Business } from "./business.model";

let mongo: MongoMemoryReplSet;
let ownerId: string;
let token: string;

const app = express();
app.use(express.json());
app.use("/api/v1/business", businessRoutes);
app.use(errorMiddleware);

const send = (method: string, path: string, body: unknown, token: string) => new Promise<{ status: number; body: any }>((resolve, reject) => {
    const payload = JSON.stringify(body);
    const request = new http.IncomingMessage(new net.Socket());
    request.method = method;
    request.url = path;
    request.headers = {
        "content-type": "application/json",
        "content-length": Buffer.byteLength(payload).toString(),
        authorization: `Bearer ${token}`,
    };
    request.push(payload);
    request.push(null);

    const response = new http.ServerResponse(request);
    let content = "";
    response.write = ((chunk: any) => { content += chunk?.toString() ?? ""; return true; }) as any;
    response.end = ((chunk?: any) => {
        content += chunk?.toString() ?? "";
        resolve({ status: response.statusCode, body: JSON.parse(content) });
        return response;
    }) as any;
    response.on("error", reject);
    (app as any).handle(request, response);
});

const businessCreateBody = (name: string) => ({
    name,
    category: "food",
    images: { profile: "https://cdn.example/profile.jpg" },
    location: {
        address: "Alexanderplatz 1, Berlin, Germany",
        cityId: "berlin",
        country: "Germany",
        latitude: 52.52,
        longitude: 13.405,
    },
});

describe("Business location update MongoDB E2E", () => {
    beforeAll(async () => {
        mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
        await mongoose.connect(mongo.getUri(), { dbName: "veci_business_location_e2e" });

        const owner = await User.create({
            name: "Location Test Owner",
            email: "business-location-owner@example.test",
            provider: "google",
            providerId: "business-location-owner",
        });
        ownerId = owner._id.toString();
        token = jwt.sign({ userId: ownerId }, process.env.JWT_SECRET!, { algorithm: "HS256" });
    }, 30000);

    afterAll(async () => {
        await mongoose.disconnect();
        await mongo?.stop();
    });

    beforeEach(async () => {
        await Business.deleteMany({});
        await User.updateOne({ _id: ownerId }, { $set: { "subscription.plan": "FREE", resourceQuotaLockVersion: 0 } });
    });

    it("creates a street address, preserves it on unrelated edits, and persists an edited address and coordinates", async () => {
        const createRequest = CreateBusinessRequestSchema.parse({
            name: "Café Köln",
            category: "food",
            images: { profile: "https://cdn.example/profile.jpg" },
            location: {
                address: "Gotenring 16, 50679 Köln, Germany",
                cityId: "Köln",
                country: "Germany",
                latitude: 50.9348,
                longitude: 6.9762,
            },
        });
        const createResponse = await send("POST", "/api/v1/business", createRequest, token);
        expect(createResponse.status).toBe(201);
        expect(createResponse.body.data.location).toEqual({
            address: "Gotenring 16, 50679 Köln, Germany",
            cityId: "Köln",
            country: "Germany",
            coordinates: { lat: 50.9348, lng: 6.9762 },
        });
        const businessId = createResponse.body.data._id as string;
        const originalLocation = {
            address: "Gotenring 16, 50679 Köln, Germany",
            cityId: "Köln",
            country: "Germany",
            coordinates: { lat: 50.9348, lng: 6.9762 },
        };

        const nameUpdate = await send("PUT", `/api/v1/business/${businessId}`, { name: "Café Köln Updated" }, token);
        expect(nameUpdate.status).toBe(200);
        expect(await Business.findById(businessId).then((business) => business?.toObject().location)).toEqual(originalLocation);

        const addressUpdate = await send("PUT", `/api/v1/business/${businessId}`, {
            location: {
                address: "Gotenring 18, 50679 Köln, Germany",
                cityId: "Köln",
                country: "Germany",
                latitude: 50.9349,
                longitude: 6.9763,
            },
        }, token);

        expect(addressUpdate.status).toBe(200);
        expect(addressUpdate.body.data.location).toEqual({
            address: "Gotenring 18, 50679 Köln, Germany",
            cityId: "Köln",
            country: "Germany",
            coordinates: { lat: 50.9349, lng: 6.9763 },
        });
        expect(OwnerBusinessResponseSchema.safeParse(addressUpdate.body).success).toBe(true);
        expect(await Business.findById(businessId).then((business) => business?.toObject().location)).toEqual(addressUpdate.body.data.location);
    });

    it("preserves the existing Business limits for FREE, BUSINESS, BUSINESS_PRO, and ENTERPRISE plans", async () => {
        const plans = [
            { name: "FREE", limit: 1 },
            { name: "BUSINESS", limit: 5 },
            { name: "BUSINESS_PRO", limit: 20 },
            { name: "ENTERPRISE", limit: Number.MAX_SAFE_INTEGER },
        ] as const;

        for (const plan of plans) {
            await Business.deleteMany({});
            await User.updateOne({ _id: ownerId }, { $set: { "subscription.plan": plan.name } });
            const createsToCheck = plan.name === "ENTERPRISE" ? 2 : plan.limit + 1;

            for (let index = 0; index < createsToCheck; index += 1) {
                const result = await send("POST", "/api/v1/business", businessCreateBody(`${plan.name} Plan Business ${index} ${new mongoose.Types.ObjectId()}`), token);
                if (index < plan.limit) {
                    expect(result.status).toBe(201);
                } else {
                    expect(result.status).toBe(409);
                    expect(result.body.code).toBe("BUSINESS_LIMIT_REACHED");
                }
            }

            expect(await Business.countDocuments({ owner: ownerId })).toBe(createsToCheck === 2 && plan.name === "ENTERPRISE" ? 2 : plan.limit);
        }
    }, 60_000);

    it("does not allow concurrent FREE Business requests to exceed the limit", async () => {
        const [first, second] = await Promise.all([
            send("POST", "/api/v1/business", businessCreateBody(`Concurrent Business A ${new mongoose.Types.ObjectId()}`), token),
            send("POST", "/api/v1/business", businessCreateBody(`Concurrent Business B ${new mongoose.Types.ObjectId()}`), token),
        ]);

        expect([first.status, second.status].sort()).toEqual([201, 409]);
        expect([first, second].find((response) => response.status === 409)?.body.code).toBe("BUSINESS_LIMIT_REACHED");
        expect(await Business.countDocuments({ owner: ownerId })).toBe(1);
    });

    it("rolls back a failed Business insert so the FREE slot remains available", async () => {
        const save = jest.spyOn(Business.prototype, "save").mockRejectedValueOnce(new Error("synthetic Business persistence failure"));
        let failed: Awaited<ReturnType<typeof send>>;
        try {
            failed = await send("POST", "/api/v1/business", businessCreateBody("Failed Business Insert"), token);
        } finally {
            save.mockRestore();
        }

        expect(failed!.status).toBe(500);
        expect(await Business.countDocuments({ owner: ownerId })).toBe(0);
        expect((await User.findById(ownerId).select("+resourceQuotaLockVersion"))?.resourceQuotaLockVersion).toBe(0);

        const retry = await send("POST", "/api/v1/business", businessCreateBody("Business Retry After Rollback"), token);
        expect(retry.status).toBe(201);
        expect(await Business.countDocuments({ owner: ownerId })).toBe(1);
        expect((await User.findById(ownerId).select("+resourceQuotaLockVersion"))?.resourceQuotaLockVersion).toBe(1);
    });
});
