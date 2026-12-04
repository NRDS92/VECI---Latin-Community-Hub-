import type { AddressInfo } from "node:net";
import mongoose from "mongoose";
import app from "../app";

async function start() {
  const uri = process.argv[2];
  if (!uri || new URL(uri).hostname !== "127.0.0.1") throw new Error("Loopback MongoDB fixture required");
  await mongoose.connect(uri, { dbName: "veci_community_e2e" });
  const server = app.listen(0, "127.0.0.1", () => {
    const { port } = server.address() as AddressInfo;
    process.send?.(`http://127.0.0.1:${port}/api/v1`);
  });
  process.once("disconnect", () => {
    server.close(() => { void mongoose.disconnect(); });
  });
}

void start().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
  process.disconnect?.();
});
