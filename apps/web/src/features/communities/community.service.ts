import {
    CreateCommunityRequestSchema,
    CommunityMembershipPolicySchema,
    ManagedCommunityMemberSchema,
    MembershipRequestSchema,
    MembershipActionSchema,
    MembershipActionResultSchema,
    PublicCommunitySchema,
    type MembershipAction,
    UpdateCommunityRequestSchema,
    CurrentCommunityClosureResponseSchema,
    CommunityClosureResponseSchema,
    type UpdateCommunityRequest,
    OwnerCommunitySchema,
    type CreateCommunityRequest,
    type OwnerCommunity,
} from "@ndrs92/contracts";

import api from "@/lib/api";

function dataFromResponse(envelope: unknown) {
    if (!envelope || typeof envelope !== "object" || !("success" in envelope) || envelope.success !== true || !("data" in envelope)) {
        throw new Error("Invalid Community response envelope");
    }
    return envelope.data;
}

const communityPath = (id: string) => "/communities/" + encodeURIComponent(id);
const closurePath = (id: string) => "/communities/v2/" + encodeURIComponent(id) + "/lifecycle/closures";

export const communityService = {
    async getMembership(id: string, signal?: AbortSignal) {
        const { data } = await api.get<{ membershipPolicy?: unknown; memberCount?: unknown }>(
            communityPath(id) + "/membership", { params: { view: "profile" }, signal },
        );
        const policy = CommunityMembershipPolicySchema.safeParse(data.membershipPolicy);
        return {
            membership: MembershipRequestSchema.parse(dataFromResponse(data)),
            policy: policy.success ? policy.data : undefined,
            memberCount: typeof data.memberCount === "number" && Number.isSafeInteger(data.memberCount) && data.memberCount >= 0
                ? data.memberCount : undefined,
        };
    },
    async join(id: string) {
        const { data } = await api.post<unknown>(communityPath(id) + "/membership");
        return MembershipRequestSchema.parse(dataFromResponse(data));
    },
    async cancelMembershipRequest(id: string) {
        await api.delete(communityPath(id) + "/membership/request");
    },
    async leave(id: string) {
        await api.delete(communityPath(id) + "/membership");
    },
    async getMemberCount(slug: string, signal?: AbortSignal) {
        const { data } = await api.get<unknown>(communityPath("slug") + "/" + encodeURIComponent(slug), { signal });
        return PublicCommunitySchema.parse(dataFromResponse(data)).memberCount;
    },
    async getMembershipRequests(id: string, signal?: AbortSignal) {
        const { data } = await api.get<unknown>(communityPath(id) + "/membership/requests", { signal });
        return ManagedCommunityMemberSchema.array().parse(dataFromResponse(data));
    },
    async getMembers(id: string, signal?: AbortSignal) {
        const { data } = await api.get<unknown>(communityPath(id) + "/members", { signal });
        return ManagedCommunityMemberSchema.array().parse(dataFromResponse(data));
    },
    async manageMember(id: string, userId: string, action: MembershipAction["action"]) {
        const { data } = await api.patch<unknown>(communityPath(id) + "/membership/" + encodeURIComponent(userId), MembershipActionSchema.parse({ action }));
        return MembershipActionResultSchema.parse(dataFromResponse(data));
    },
    async getOwner(id: string, signal?: AbortSignal) {
        const { data } = await api.get<unknown>(communityPath(id) + "/owner", { signal });
        return OwnerCommunitySchema.parse(dataFromResponse(data));
    },
    async update(id: string, input: UpdateCommunityRequest) {
        const { data } = await api.patch<unknown>(communityPath(id), UpdateCommunityRequestSchema.parse(input));
        return OwnerCommunitySchema.parse(dataFromResponse(data));
    },
    async getCurrentClosure(id: string, signal?: AbortSignal) {
        const { data } = await api.get<unknown>(closurePath(id), { signal });
        return CurrentCommunityClosureResponseSchema.parse(data).data;
    },
    async requestClosure(id: string) {
        const { data } = await api.post<unknown>(closurePath(id), {});
        return CommunityClosureResponseSchema.parse(data).data;
    },
    async createCommunity(input: CreateCommunityRequest): Promise<OwnerCommunity> {
        const payload = CreateCommunityRequestSchema.parse(input);
        const response = await api.post<unknown>("/communities", payload);

        if (response.status !== 201) {
            throw new Error("The Community API did not return a creation response.");
        }

        return OwnerCommunitySchema.parse(dataFromResponse(response.data));
    },
};
