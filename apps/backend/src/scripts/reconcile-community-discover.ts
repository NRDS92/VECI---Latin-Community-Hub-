import mongoose from "mongoose";
import { reconcileCommunityDiscoverBatch } from "../modules/community/community-discover.reconciliation";

const run = async () => {
  const args = process.argv.slice(2);
  const options = new Set(args.map((arg) => arg.split("=")[0]));
  if (options.size !== args.length || args.some((arg) => !/^(?:--apply|--limit=\d+|--after=[a-fA-F0-9]{24})$/.test(arg))) {
    throw new Error("Expected optional --apply, --limit=1..500 and --after=<ObjectId>");
  }
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("Set MONGO_URI explicitly");
  const limit = args.find((arg) => arg.startsWith("--limit="))?.slice(8);
  const after = args.find((arg) => arg.startsWith("--after="))?.slice(8);
  const apply = options.has("--apply");
  await mongoose.connect(uri, { autoIndex: false, autoCreate: false });
  try {
    const result = await reconcileCommunityDiscoverBatch({ after, limit: limit ? Number(limit) : undefined, apply });
    console.log(JSON.stringify({ mode: apply ? "apply" : "dry-run", ...result }));
  } finally {
    await mongoose.disconnect();
  }
};

run().catch((error: unknown) => {
  console.error("Community Discover reconciliation failed", error instanceof Error ? error.name : "Unknown error");
  process.exitCode = 1;
});
