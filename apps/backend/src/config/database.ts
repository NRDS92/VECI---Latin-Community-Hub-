import mongoose from "mongoose";
import dotenv from "dotenv";
import { ensureRequiredIndexes } from "./database-indexes";

dotenv.config();

const CONNECTION_TIMEOUT_MS = 10_000;
const PROBE_TIMEOUT_MS = 3_000;

export const databaseConnected = () => mongoose.connection.readyState === 1;

export const pingDatabase = async () => {
  const db = mongoose.connection.db;
  if (!databaseConnected() || !db) throw new Error("Database disconnected");
  await db.command({ ping: 1 }, { timeoutMS: PROBE_TIMEOUT_MS, readPreference: "primary" });
};

export const connectDB = async (): Promise<void> => {
  let phase = "configuration";
  try {
    const mongoURI = process.env.MONGO_URI;
    if (!mongoURI) throw new Error("MONGO_URI not configured");

    phase = "connection";
    console.log(`[startup] Connecting to MongoDB (selection timeout ${CONNECTION_TIMEOUT_MS} ms)`);
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: CONNECTION_TIMEOUT_MS,
      connectTimeoutMS: CONNECTION_TIMEOUT_MS,
    });

    phase = "transaction topology";
    const hello = await mongoose.connection.db!.admin().command({ hello: 1 }, { timeoutMS: PROBE_TIMEOUT_MS });
    if ((!hello.setName && hello.msg !== "isdbgrid") || hello.logicalSessionTimeoutMinutes == null) {
      console.error("[startup] MongoDB must support transactions via a replica set or sharded cluster");
      throw new Error("MongoDB transaction topology required");
    }

    phase = "required indexes";
    await ensureRequiredIndexes();

    phase = "readiness ping";
    await pingDatabase();
  } catch (error) {
    const code = (error as { code?: unknown }).code;
    console.error(`[startup] MongoDB ${phase} failed`, { code: typeof code === "number" ? code : "unknown" });
    throw error;
  }
};
