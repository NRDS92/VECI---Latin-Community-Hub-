import { Freelancer } from "../../../modules/freelancer/freelancer.model";
import { MODERATION_STATUS } from "../../constants/moderation";
import { PUBLIC_CONTENT_TYPES } from "../../public-content/constants/public-content.types";
import { getPublishedEntityIds } from "../eligibility/discoverability.service";
export interface FreelancerDiscoveryQuery { city?: string; category?: string; search?: string; excludeEntityIds?: string[]; limit?: number; }
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const findDiscoverableFreelancers = async (query: FreelancerDiscoveryQuery = {}) => {
  const published = await getPublishedEntityIds(PUBLIC_CONTENT_TYPES.FREELANCER);
  if (!published.length) return [];
  const filters: Record<string, unknown> = { _id: { $in: published }, status: "active", "moderation.status": MODERATION_STATUS.APPROVED };
  if (query.city?.trim()) filters.cityId = { $regex: escapeRegex(query.city.trim()), $options: "i" };
  if (query.category && query.category !== "All") filters.category = query.category.toLowerCase();
  if (query.search?.trim()) { const regex = new RegExp(escapeRegex(query.search.trim()), "i"); filters.$or = [{ displayName: regex }, { headline: regex }, { specialties: regex }, { services: regex }]; }
  if (query.excludeEntityIds?.length) filters._id = { $in: published, $nin: query.excludeEntityIds };
  return Freelancer.find(filters).sort({ createdAt: -1, _id: -1 }).limit(Math.min(Math.max(query.limit ?? 20, 1), 100));
};