import axios from "axios";
import {
    AvailableEventOrganizersResponseSchema,
    type CreateEventRequest,
    type UpdateEventRequest,
} from "@ndrs92/contracts";
import api from "@/lib/api";
import type { ApiResponse } from "@/features/auth/types";
import type { Event, ManagedEvent } from "./events.types";

export const eventsService = {
    async getOrganizers(signal?: AbortSignal) {
        const { data } = await api.get<unknown>("/events/organizers", { signal });
        return AvailableEventOrganizersResponseSchema.parse(data).data;
    },

    createEvent(data: CreateEventRequest) {
        return api.post<ApiResponse<Event>>("/events", data);
    },

    updateEvent(id: string, data: UpdateEventRequest) {
        return api.patch<ApiResponse<Event>>("/events/" + encodeURIComponent(id), data);
    },

    deleteEvent(id: string) {
        return api.delete("/events/" + encodeURIComponent(id));
    },

    uploadEventAttachment(eventId: string, file: File) {
        const body = new FormData();
        body.append("attachment", file);
        return api.post("/events/" + encodeURIComponent(eventId) + "/attachment", body);
    },

    async getManageableEvents(signal?: AbortSignal) {
        try {
            const response = await api.get<ApiResponse<ManagedEvent[]>>("/events/me/manageable", { signal });
            return { events: response.data.data, legacy: false };
        } catch (error) {
            if (!axios.isAxiosError(error) || error.response?.status !== 404) throw error;
            const [response, organizers] = await Promise.all([
                api.get<ApiResponse<(ManagedEvent | null)[]>>("/events/me", { signal }),
                eventsService.getOrganizers(signal),
            ]);
            const eligible = new Set(organizers.map(item => item.type + ":" + item.id));
            const events = response.data.data.filter((event): event is ManagedEvent => {
                if (!event) return false;
                const key = event.organizer ? event.organizer.type + ":" + event.organizer.id
                    : event.businessId ? "business:" + event.businessId : undefined;
                return !key || eligible.has(key);
            });
            return { events, legacy: true };
        }
    },
};
