import mongoose from "mongoose";
import dotenv from "dotenv";
import { ensureRequiredIndexes } from "./database-indexes";

dotenv.config();

export const connectDB = async (): Promise<void> => {
  const mongoURI = process.env.MONGO_URI;
  if (!mongoURI) throw new Error("MONGO_URI not defined in environment variables");

  await mongoose.connect(mongoURI);
  await ensureRequiredIndexes();
  console.log("MongoDB connected successfully");
};
