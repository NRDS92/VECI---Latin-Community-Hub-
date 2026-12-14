import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import api from "../../lib/api";
import BusinessOffersModeration from "./BusinessOffersModeration";

vi.mock("../../lib/api", () => ({ default: { get: vi.fn(), post: vi.fn() } }));

const businessId = "507f1f77bcf86cd799439011";
const promotionId = "507f1f77bcf86cd799439012";
const resource = `/admin/businesses/${businessId}`;
const at = "2026-01-01T10:00:00Z";
const response = { data: { success: true, data: {
    id: promotionId, businessId, hidden: false, state: "published", revision: 3,
    reports: [{ id: promotionId, reason: "Inaccurate price", at }],
    history: [{ action: "restore", revision: 2, at, reason: "Reviewed terms" }],
} } };
const httpError = (status: number) => ({ isAxiosError: true, response: { status } });

beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.get).mockImplementation(async (path) => path === resource + "/promotions"
        ? { data: { success: true, data: { items: [{
            id: promotionId, title: "Evening offers", state: "withdrawn", hidden: true,
            revision: 3, reportCount: 2, createdAt: at, updatedAt: at,
        }] } } }
        : response);
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) {
        this.setAttribute("open", "");
    } });
    Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) {
        this.removeAttribute("open");
    } });
});

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("Business offer moderation", () => {
    it("renders reports and audit history and selects a promotion from the automatically loaded list", async () => {
        render(<BusinessOffersModeration businessId={businessId} />);
        expect(await screen.findByText("Inaccurate price")).toBeTruthy();
        expect(screen.getByText("Reviewed terms")).toBeTruthy();
        fireEvent.click(await screen.findByRole("button", { name: /Evening offers.*withdrawn.*Hidden.*2 reports/i }));
        await waitFor(() => expect(api.get).toHaveBeenCalledWith(
            `${resource}/promotions/${promotionId}/moderation`, { signal: expect.any(AbortSignal) },
        ));
    });

    it("requires a reason and refreshes a stale revision without resubmitting", async () => {
        vi.mocked(api.post).mockRejectedValueOnce(httpError(412));
        render(<BusinessOffersModeration businessId={businessId} />);
        fireEvent.click(await screen.findByRole("button", { name: "Hide menu" }));
        const confirm = screen.getByRole("button", { name: "Confirm hide" }) as HTMLButtonElement;
        expect(confirm.disabled).toBe(true);
        fireEvent.change(screen.getByLabelText("Moderation reason"), { target: { value: "  Review price  " } });
        fireEvent.click(confirm);
        expect(await screen.findByText(/This resource changed/)).toBeTruthy();
        expect(api.post).toHaveBeenCalledWith(`${resource}/menu/hide`, { reason: "Review price" }, {
            headers: { "If-Match": '"3"' },
        });
        expect(api.post).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(vi.mocked(api.get).mock.calls.filter(([url]) => url === resource + "/menu/moderation")).toHaveLength(2));
    });

    it.each([
        [404, "No menu found for this business."],
        [403, "Moderation access is unavailable for this session or service."],
        [500, "Could not load moderation details."],
    ])("handles HTTP %s independently", async (code, message) => {
        vi.mocked(api.get).mockRejectedValueOnce(httpError(code));
        render(<BusinessOffersModeration businessId={businessId} />);
        expect(await screen.findByText(message)).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Hide menu" })).toBeNull();
    });
});


it("keeps menu details usable when the promotion list fails", async () => {
    vi.mocked(api.get).mockImplementation(async (path) => {
        if (path === resource + "/promotions") throw httpError(500);
        return response;
    });
    render(<BusinessOffersModeration businessId={businessId} />);
    expect(screen.getByText("Loading promotions…")).toBeTruthy();
    expect(await screen.findByText("Could not load promotions.")).toBeTruthy();
    expect(await screen.findByRole("button", { name: "Hide menu" })).toBeTruthy();
});

it("refreshes both the promotion details and list on a stale action", async () => {
    vi.mocked(api.post).mockRejectedValueOnce(httpError(412));
    render(<BusinessOffersModeration businessId={businessId} />);
    fireEvent.click(await screen.findByRole("button", { name: /Evening offers/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Hide promotion" }));
    fireEvent.change(screen.getByLabelText("Moderation reason"), { target: { value: "Review promotion" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm hide" }));
    expect(await screen.findByText(/This resource changed/)).toBeTruthy();
    await waitFor(() => {
        const paths = vi.mocked(api.get).mock.calls.map(([url]) => url);
        expect(paths.filter(url => url === resource + "/promotions")).toHaveLength(2);
        expect(paths.filter(url => url === resource + "/promotions/" + promotionId + "/moderation")).toHaveLength(2);
    });
    expect(api.post).toHaveBeenCalledTimes(1);
});


it("refreshes the promotion listing after a successful hide", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: { success: true, data: {
        id: promotionId, businessId, revision: 4, hidden: true, state: "published",
        draft: { type: "happy_hour", title: "Evening offers" }, warnings: [],
    } } });
    render(<BusinessOffersModeration businessId={businessId} />);
    fireEvent.click(await screen.findByRole("button", { name: /Evening offers/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Hide promotion" }));
    fireEvent.change(screen.getByLabelText("Moderation reason"), { target: { value: "Review promotion" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm hide" }));
    expect(await screen.findByText("Resource hidden.")).toBeTruthy();
    await waitFor(() => expect(vi.mocked(api.get).mock.calls.filter(
        ([path]) => path === resource + "/promotions",
    )).toHaveLength(2));
});
