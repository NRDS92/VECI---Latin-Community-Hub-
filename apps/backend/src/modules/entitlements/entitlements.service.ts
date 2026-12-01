import mongoose, { type ClientSession } from "mongoose";
import { Business } from "../business/business.model";
import { Community } from "../community/community.models";
import { Freelancer } from "../freelancer/freelancer.model";
import { User } from "../users/user.model";
import { AppError } from "../../shared/errors/AppError";
import { SUBSCRIPTION_CONFIG } from "../../shared/config/subscription.config";

export type QuotaResource = "business" | "community" | "freelancer";

/**
 * Serializes resource-creation checks on the owning User document. The
 * conflicting user write makes MongoDB retry one concurrent transaction;
 * its subsequent count then sees the first committed resource. All callers
 * must invoke this within the same transaction as their resource insert.
 */
export const reserveResourceQuota = async (
  session: ClientSession,
  ownerId: string,
  resource: QuotaResource,
): Promise<void> => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) {
    throw new AppError("Invalid user ID", 400, "INVALID_ID");
  }
  const user = await User.findByIdAndUpdate(
    ownerId,
    { $inc: { resourceQuotaLockVersion: 1 } },
    { returnDocument: "after", session },
  );
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  const limit = resource === "business"
    ? SUBSCRIPTION_CONFIG[user.subscription.plan]?.maxBusinesses
    : 1;
  if (!limit) throw new AppError("Invalid subscription plan", 500, "INVALID_SUBSCRIPTION_PLAN");

  const owner = new mongoose.Types.ObjectId(ownerId);
  const count = resource === "business"
    ? await Business.countDocuments({ owner }).session(session)
    : resource === "community"
      ? await Community.countDocuments({ owner }).session(session)
      : await Freelancer.countDocuments({ ownerId: owner }).session(session);

  if (count >= limit) {
    const legacyCode = resource === "business" ? "BUSINESS_LIMIT_REACHED" : "RESOURCE_LIMIT_REACHED";
    throw new AppError(
      `The ${resource} profile allowance has been reached.`,
      409,
      legacyCode,
      { resourceType: resource, limit },
    );
  }
};
