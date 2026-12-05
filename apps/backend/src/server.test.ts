import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { createStartupServer } from "./server";

describe("HTTP startup readiness", () => {
  it("binds before indexes finish and admits traffic only after database readiness", async () => {
    let finishIndexes!: () => void;
    const indexes = new Promise<void>(resolve => { finishIndexes = resolve; });
    let connected = true;
    const ping = jest.fn<Promise<void>, []>().mockResolvedValue(undefined);
    const { server, initializeDatabase } = createStartupServer({
      initialize: () => indexes, connected: () => connected, ping,
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const api = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const starting = initializeDatabase();
    try {
      expect((await fetch(api + "/livez")).status).toBe(200);
      expect((await fetch(api + "/readyz")).status).toBe(503);
      expect((await fetch(api + "/")).status).toBe(503);
      expect((await fetch(api + "/api/v1/communities/v2/discover")).status).toBe(503);
      expect((await fetch(api + "/api/v1/auth/login", { method: "POST" })).status).toBe(503);
      expect(ping).not.toHaveBeenCalled();

      finishIndexes();
      await starting;
      expect((await fetch(api + "/readyz")).status).toBe(200);
      expect(await (await fetch(api + "/")).json()).toEqual({ message: "Veci API running" });

      ping.mockRejectedValueOnce(new Error("primary unavailable"));
      expect((await fetch(api + "/readyz")).status).toBe(503);
      connected = false;
      expect((await fetch(api + "/")).status).toBe(503);
      expect((await fetch(api + "/livez")).status).toBe(200);
      connected = true;
      expect((await fetch(api + "/readyz")).status).toBe(200);
    } finally {
      finishIndexes();
      await starting.catch(() => {});
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });

  it.each([
    ["index rejection", () => Promise.reject(new Error("index build rejected")), "index build rejected"],
    ["stalled index build", () => new Promise<void>(() => {}), "Database startup deadline exceeded"],
  ] as const)("never becomes ready after %s", async (_scenario, initialize, error) => {
    const { server, initializeDatabase } = createStartupServer({
      initialize, connected: () => true, timeoutMs: 25,
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const api = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      await expect(initializeDatabase()).rejects.toThrow(error);
      expect((await fetch(api + "/readyz")).status).toBe(503);
      expect((await fetch(api + "/api/v1/communities/v2/discover")).status).toBe(503);
    } finally {
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });
});
