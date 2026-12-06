import {
    CreateCommunityRequestSchema,
    UpdateCommunityRequestSchema,
    CurrentCommunityClosureResponseSchema,
    CommunityClosureResponseSchema,
    type UpdateCommunityRequest,
    OwnerCommunitySchema,
    type CreateCommunityRequest,
    type OwnerCommunity,
} from "@ndrs92/contracts";

import api from "@/lib/api";

function ownerFromResponse(envelope: unknown): OwnerCommunity {
    if (!envelope || typeof envelope !== "object" || !("success" in envelope) || envelope.success !== true || !("data" in envelope)) {
        throw new Error("Invalid Community response envelope");
    }
    return OwnerCommunitySchema.parse(envelope.data);
}

const communityPath = (id: string) => "/communities/" + encodeURIComponent(id);
const closurePath = (id: string) => "/communities/v2/" + encodeURIComponent(id) + "/lifecycle/closures";

export const communityService = {
    async getOwner(id: string, signal?: AbortSignal) {
        const { data } = await api.get<unknown>(communityPath(id) + "/owner", { signal });
        return ownerFromResponse(data);
    },
    async update(id: string, input: UpdateCommunityRequest) {
        const { data } = await api.patch<unknown>(communityPath(id), UpdateCommunityRequestSchema.parse(input));
        return ownerFromResponse(data);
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

        return ownerFromResponse(response.data);
    },
};
