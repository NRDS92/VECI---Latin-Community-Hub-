import mongoose from "mongoose";
import { AppError } from "../../shared/errors/AppError";
import { User } from "./user.model";

/** Serialize new user references with account deletion on the User document. */
export const tryLockActiveAccount = async (userId: string | mongoose.Types.ObjectId, session: mongoose.ClientSession) => {
  const result = await User.updateOne(
    { _id: userId, accountStatus: { $ne: "pending_deletion" } },
    { $inc: { resourceQuotaLockVersion: 1 } },
    { session, timestamps: false },
  );
  return result.matchedCount === 1;
};

export const lockActiveAccount = async (userId: string, session: mongoose.ClientSession) => {
  if (!await tryLockActiveAccount(userId, session)) throw new AppError("Active account required", 403, "ACCOUNT_INACTIVE");
};

/** Keep retry and commit within the driver's transaction deadline. */
export const withAccountTransaction = async <T>(
  userId: string,
  work: (session: mongoose.ClientSession) => Promise<T>,
): Promise<T> => {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => {
      await lockActiveAccount(userId, session);
      return work(session);
    }, { timeoutMS: 15_000 });
  } finally {
    await session.endSession();
  }
};
