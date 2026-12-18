import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import { apiCors } from "./cors.middleware";
import { createAuthRateLimiter, resetAuthRateLimitState } from "./auth-rate-limit.middleware";

const origin = "https://www.veci-latin.com";

describe("API CORS and rate-limit responses", () => {
  it("allows known origins, handles preflight, and preserves proxy-scoped rate limits", async () => {
    resetAuthRateLimitState();
    const app = express();
    app.set("trust proxy", 1);
    app.use(apiCors);
    app.get("/discover", (_req, res) => res.json({ success: true }));
    app.get("/limited", createAuthRateLimiter({ limit: 1, windowMs: 60_000 }), (_req, res) => res.sendStatus(200));
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const api = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const allowed = await fetch(api + "/discover", { headers: { Origin: origin } });
      expect(allowed.status).toBe(200);
      expect(allowed.headers.get("access-control-allow-origin")).toBe(origin);
      expect(allowed.headers.get("vary")).toContain("Origin");
      for (const consumer of [
        "https://veci-latin.com", "https://veci-web-app.vercel.app",
        "https://veci-admin-eta.vercel.app", "https://veci-admin-git-main-ndrss-projects.vercel.app",
        "http://127.0.0.1:3200",
      ]) {
        const response = await fetch(api + "/discover", { headers: { Origin: consumer } });
        expect(response.headers.get("access-control-allow-origin")).toBe(consumer);
      }
      const denied = await fetch(api + "/discover", { headers: { Origin: "https://www.veci-latin.com.evil.example" } });
      expect(denied.headers.get("access-control-allow-origin")).toBeNull();
      const native = await fetch(api + "/discover");
      expect(native.status).toBe(200);
      const preflight = await fetch(api + "/limited", { method: "OPTIONS", headers: {
        Origin: origin, "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization",
      } });
      expect(preflight.status).toBe(204);
      expect(preflight.headers.get("access-control-allow-origin")).toBe(origin);
      expect(preflight.headers.get("access-control-allow-headers")).toContain("authorization");
      const request = (forwarded: string) => fetch(api + "/limited", {
        headers: { Origin: origin, "X-Forwarded-For": forwarded },
      });
      expect((await request("198.51.100.1, 203.0.113.1")).status).toBe(200);
      const limited = await request("198.51.100.2, 203.0.113.1");
      expect(limited.status).toBe(429);
      expect(limited.headers.get("access-control-allow-origin")).toBe(origin);
      expect(limited.headers.get("access-control-expose-headers")).toContain("Retry-After");
      expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
      expect(await limited.json()).toMatchObject({ code: "RATE_LIMITED" });
      expect((await request("198.51.100.1, 203.0.113.2")).status).toBe(200);
    } finally {
      resetAuthRateLimitState();
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });
});
