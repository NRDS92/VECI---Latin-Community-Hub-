import { api } from "../../../api/clients";
import { AvailableEventOrganizerSchema, CreateEventRequestSchema, type CreateEventRequest, type UpdateEventRequest } from "@ndrs92/contracts";

export const createEvent = async (input: CreateEventRequest) => {
  const data = CreateEventRequestSchema.parse(input);
  const config = { _retry: true, timeout: 15_000 };
  const res = await api.post("/events", data, config);
  return res.data.data;
};

export const getAvailableEventOrganizers = async () => {
  const res = await api.get("/events/organizers");
  return AvailableEventOrganizerSchema.array().parse(res.data.data);
};

export const getMyEvents = async () => {
    try {
        const res = await api.get("/events/me");

        return res.data.data;
    } catch (error: any) {
        console.log("API ERROR:", error?.response?.data || error.message);
        throw error;
    }
};

export const updateEvent = async (id: string, data: UpdateEventRequest) => {
    const res = await api.patch(`/events/${id}`, data);
    return res.data.data;
};

export const deleteEvent = async (id: string) => {
    console.log("DELETING EVENT:", id);

    const res = await api.delete(`/events/${id}`);

    console.log("DELETE RESPONSE:", res.data);

    return res.data;
};
