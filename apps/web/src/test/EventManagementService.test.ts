import { afterEach, describe, expect, it, vi } from "vitest";
import { eventsService } from "@/features/events/events.service";

const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/api", () => ({ default: api }));

const reply = (data: unknown) => ({ data: { success: true, data } });
const error = (status: number) => ({ isAxiosError: true, response: { status } });

afterEach(() => vi.resetAllMocks());

describe("Event management transport", () => {
    it("uses the management API without limiting the response to the creator", async () => {
        const event = { _id: "shared", createdBy: "another-admin" };
        api.get.mockResolvedValueOnce(reply([event]));
        await expect(eventsService.getManageableEvents()).resolves.toEqual({ events: [event], legacy: false });
        expect(api.get).toHaveBeenCalledTimes(1);
    });

    it("retains authorized and legacy organizerless events if the deployed API has no management listing", async () => {
        const owned = { _id: "owned", organizer: { type: "community", id: "club" } };
        const historical = { _id: "legacy" };
        api.get.mockRejectedValueOnce(error(404))
            .mockResolvedValueOnce(reply([owned, historical, null, { _id: "revoked", organizer: { type: "community", id: "other" } }]))
            .mockResolvedValueOnce(reply([{ type: "community", id: "club", name: "Club", slug: "club" }]));
        await expect(eventsService.getManageableEvents()).resolves.toEqual({ events: [owned, historical], legacy: true });
        expect(api.get.mock.calls.map(([url]) => url)).toEqual(["/events/me/manageable", "/events/me", "/events/organizers"]);
    });

    it("does not fall back after an authorization failure", async () => {
        const failure = error(403);
        api.get.mockRejectedValueOnce(failure);
        await expect(eventsService.getManageableEvents()).rejects.toEqual(failure);
        expect(api.get).toHaveBeenCalledTimes(1);
    });
});
