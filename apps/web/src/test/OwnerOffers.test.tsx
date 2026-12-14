import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import OwnerOffers from "@/features/business/OwnerOffers";

const m = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), post: vi.fn() }));
vi.mock("@/lib/api", () => ({ default: m }));
vi.mock("@/features/business/OwnerOfferNavigation", () => ({ default: () => null }));
vi.mock("next-intl", () => ({ useLocale: () => "en" }));
vi.mock("@/i18n/navigation", () => ({
    Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("@/features/account/favorites/useMyBusinesses", () => ({
    useMyBusinesses: () => ({ businesses: [{
        _id: "000000000000000000000001", category: "food", subCategory: "cafe", name: "Test cafe",
    }], loading: false, error: null }),
}));

const businessId = "000000000000000000000001";
const menu = { businessId, revision: 6, state: "published", hidden: false,
    draft: { sections: [{ id: "food", name: "Current name", items: [] }],
        attachments: [{ id: "link", kind: "external", title: "Menu", url: "https://example.test/menu" }] } };
const permissions = { businessId, draftManagement: true, publication: true, assetManagement: false,
    safety: { pause: false, withdraw: true, delete: true }, publishedRevision: 3 };
const reply = (data: unknown) => ({ data: { success: true, data } });
const disabled = { isAxiosError: true, response: { status: 403, data: { code: "BUSINESS_OFFER_DISABLED" } } };

afterEach(() => { cleanup(); vi.resetAllMocks(); vi.restoreAllMocks(); });

it("preserves draft permission after publication denial and shows the distinct snapshot revision", async () => {
    m.get.mockImplementation(async (path: string) => reply(path.endsWith("/capabilities") ? permissions : menu));
    m.post.mockRejectedValue(disabled);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<OwnerOffers businessId={businessId} kind="menu" />);
    expect(await screen.findByText("Published revision 3")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Publish" }));
    await screen.findByRole("alert");
    expect(screen.queryByRole("button", { name: "Publish" })).toBeNull();
    fireEvent.change(screen.getByDisplayValue("Current name"), { target: { value: "Edited name" } });
    expect(screen.getByRole("button", { name: "Save draft" })).toBeEnabled();
});

it("retains unsaved input when a draft save is rejected", async () => {
    m.get.mockImplementation(async (path: string) => reply(path.endsWith("/capabilities") ? permissions : menu));
    m.put.mockRejectedValue(disabled);
    render(<OwnerOffers businessId={businessId} kind="menu" />);
    const name = await screen.findByDisplayValue("Current name");
    await waitFor(() => expect(name).toBeEnabled());
    fireEvent.change(name, { target: { value: "Unsaved name" } });
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    await screen.findByRole("alert");
    expect(name).toHaveValue("Unsaved name");
    expect(screen.getByRole("button", { name: "Save draft" })).toBeDisabled();
    expect(screen.queryByText("Draft saved")).toBeNull();
});
