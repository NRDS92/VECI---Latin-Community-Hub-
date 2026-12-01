import api from "@/lib/api";
import { PublicBusinessSchema, PublicFreelancerSchema } from "@ndrs92/contracts";

import {
    DiscoverQuery,
    DiscoverData,
} from "./discover.types";

import { ApiResponse } from "@/features/auth/types";

export const discoverService = {

    async getDiscoverFeed(
        params: DiscoverQuery = {}
    ) {
        const response = await api.get<ApiResponse<DiscoverData>>(
            "/discover",
            {
                params,
            }
        );

        if (!response.data.success) return response;

        return {
            ...response,
            data: {
                ...response.data,
                data: {
                    ...response.data.data,
                    recommended: response.data.data.recommended.map((item) => {
                        if (item.type === "event") return item;
                        const { type, ...business } = item;
                        if (type === "freelancer") {
                            return { ...PublicFreelancerSchema.parse(business), type };
                        }
                        return {
                            ...PublicBusinessSchema.parse(business),
                            type,
                        };
                    }),
                },
            },
        };
    },

};
