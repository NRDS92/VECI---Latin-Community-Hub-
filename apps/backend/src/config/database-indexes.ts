import { BusinessMenu, BusinessOfferModeration, BusinessOfferReport, BusinessPromotion } from "../modules/business-offers/business-offer.model";
import { BusinessFollow } from "../modules/business/business-follow.model";
import { BusinessBehavior } from "../modules/business/business-behavior.model";
import { BusinessBehaviorRateLimit } from "../modules/business/business-behavior-rate-limit.model";
import { User } from "../modules/users/user.model";
import { CommunityLifecycleRequest } from "../modules/community/community-lifecycle.model";
import { Community, CommunityMembership, CommunityNotification, CommunityContentReport } from "../modules/community/community.models";
import { EventEngagementDay } from "../modules/event-analitycs/eventEngagementDay.model";
import { EventAnalytics } from "../modules/event-analitycs/eventAnalytics.model";
import { Publication } from "../shared/public-content/publication/publication.model";

export const startupIndexModels = [
  BusinessFollow, BusinessBehavior, BusinessBehaviorRateLimit, User,
  Community, CommunityLifecycleRequest, CommunityMembership, CommunityNotification, CommunityContentReport, EventAnalytics, EventEngagementDay, Publication,
  BusinessMenu, BusinessPromotion, BusinessOfferModeration, BusinessOfferReport,
] as const;

export const ensureRequiredIndexes = async () => {
  for (const model of startupIndexModels) {
    try {
      console.log(`[startup] Ensuring required indexes for ${model.collection.name}`);
      await model.createIndexes();
    } catch (error) {
      const code = (error as { code?: unknown }).code;
      console.error(`[startup] Required index initialization failed for ${model.collection.name}`, { code: typeof code === "number" ? code : "unknown" });
      throw new Error(
        `Required indexes failed for ${model.collection.name} (code ${typeof code === "number" ? code : "unknown"}). Check the index rollout handoff.`,
        { cause: error },
      );
    }
  }
};
