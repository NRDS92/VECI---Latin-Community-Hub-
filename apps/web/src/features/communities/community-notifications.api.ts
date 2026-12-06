import { CommunityInteractionNotificationPageSchema } from "@ndrs92/contracts";
import api from "@/lib/api";

const path = "/communities/v2/interaction-notifications";
export const inboxChanged = "veci-community-inbox-changed";
export const inboxApi = {
    async list(filter: "all" | "unread", cursor?: string, signal?: AbortSignal, limit?: number) {
        const { data } = await api.get(path, { params: { filter, cursor, limit }, signal });
        return CommunityInteractionNotificationPageSchema.parse(data.data);
    },
    async read(id: string) {
        await api.patch(path + "/" + encodeURIComponent(id) + "/read");
        window.dispatchEvent(new Event(inboxChanged));
    },
    async readAll() {
        await api.patch(path + "/read-all");
        window.dispatchEvent(new Event(inboxChanged));
    },
};
