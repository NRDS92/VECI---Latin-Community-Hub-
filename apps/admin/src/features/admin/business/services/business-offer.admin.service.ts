import {
    BusinessOfferAdminModerationResponseSchema,
    BusinessOfferAdminPromotionListResponseSchema,
    BusinessOfferModerationRequestSchema,
    OwnerBusinessMenuResponseSchema,
    OwnerBusinessPromotionResponseSchema,
    ResourceRevisionSchema,
} from "@ndrs92/contracts";
import api from "../../../../lib/api";

export type ModerationResource = { businessId: string; promotionId?: string };
export type ModerationAction = "hide" | "restore";

function resourcePath({ businessId, promotionId }: ModerationResource) {
    const business = `/admin/businesses/${encodeURIComponent(businessId)}`;
    return promotionId ? `${business}/promotions/${encodeURIComponent(promotionId)}` : `${business}/menu`;
}

export async function inspectBusinessOffer(resource: ModerationResource, signal?: AbortSignal) {
    const response = await api.get(`${resourcePath(resource)}/moderation`, { signal });
    const data = BusinessOfferAdminModerationResponseSchema.parse(response.data).data;
    if (data.businessId !== resource.businessId || (resource.promotionId && data.id !== resource.promotionId)) {
        throw new Error("Moderation response does not match the selected resource.");
    }
    return data;
}

export type OfferModeration = Awaited<ReturnType<typeof inspectBusinessOffer>>;

export async function moderateBusinessOffer(
    resource: ModerationResource,
    action: ModerationAction,
    revision: number,
    reason: string,
) {
    const body = BusinessOfferModerationRequestSchema.parse({ reason });
    const currentRevision = ResourceRevisionSchema.parse(revision);
    const response = await api.post(`${resourcePath(resource)}/${action}`, body, {
        headers: { "If-Match": `"${currentRevision}"` },
    });
    const schema = resource.promotionId ? OwnerBusinessPromotionResponseSchema : OwnerBusinessMenuResponseSchema;
    schema.parse(response.data);
}

export async function listAdminBusinessPromotions(businessId: string, cursor?: string, signal?: AbortSignal) {
    const response = await api.get(`/admin/businesses/${encodeURIComponent(businessId)}/promotions`, {
        params: { cursor }, signal,
    });
    return BusinessOfferAdminPromotionListResponseSchema.parse(response.data).data;
}

export type AdminPromotionPage = Awaited<ReturnType<typeof listAdminBusinessPromotions>>;