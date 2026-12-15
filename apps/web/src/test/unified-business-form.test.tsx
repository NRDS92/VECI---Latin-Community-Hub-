import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import BusinessForm from "@/components/create/BusinessForm";
import { ownerBusinessFixture } from "./fixtures/business";

const m = vi.hoisted(() => ({
    create: vi.fn(), update: vi.fn(), capabilities: vi.fn(), save: vi.fn(), read: vi.fn(),
    list: vi.fn(), push: vi.fn(), notify: vi.fn(),
}));
vi.mock("next-intl", () => ({ useLocale: () => "en" }));
vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => ({ user: { _id: "test-owner" } }) }));
vi.mock("@/i18n/navigation", () => ({
    useRouter: () => ({ push: m.push }),
    Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("@/components/notifications/NotificationProvider", () => ({ useNotification: () => ({ notify: m.notify }) }));
vi.mock("@/features/business/business.service", () => ({ businessService: { createBusiness: m.create, updateBusiness: m.update } }));
vi.mock("@/features/business/owner-offers", async importOriginal => ({
    ...await importOriginal<typeof import("@/features/business/owner-offers")>(),
    readOfferCapabilities: m.capabilities, saveOffer: m.save, readOffer: m.read, listPromotions: m.list,
}));
vi.mock("@/features/business/OwnerOfferNavigation", () => ({ default: () => null }));
vi.mock("@/components/location/LocationSelector", () => ({
    default: ({ onChange }: { onChange: (value: object) => void }) => <button type="button" onClick={() => onChange({
        city: "Berlin", country: "Germany", formattedAddress: "1 Test Street", latitude: 52.52, longitude: 13.4,
    })}>Choose test location</button>,
}));
vi.mock("@/components/create/BusinessImagesSection", () => ({
    default: ({ onProfileChange }: { onProfileChange: (value: string) => void }) => <button type="button"
        onClick={() => onProfileChange("https://example.test/profile.jpg")}>Choose test image</button>,
}));
vi.mock("@/components/create/BusinessDetailsSection", () => ({ default: () => null }));
vi.mock("@/components/create/BusinessCategorySection", () => ({
    default: ({ onSubCategoryChange }: { onSubCategoryChange: (value: string) => void }) => <>
        <button type="button" onClick={() => onSubCategoryChange("cafe")}>Café category</button>
        <button type="button" onClick={() => onSubCategoryChange("bakery")}>Bakery category</button>
    </>,
}));

const id = "000000000000000000000001";
const business = { ...ownerBusinessFixture, _id: id, subCategory: "cafe" as const };
const response = { data: { success: true, data: business } };
const permissions = { businessId: id, draftManagement: true, publication: false, assetManagement: false,
    safety: { pause: false, withdraw: false, delete: false }, publishedRevision: null };
const noMenu = { isAxiosError: true, response: { status: 404 } };

beforeEach(() => {
    sessionStorage.clear();
    m.create.mockResolvedValue(response);
    m.update.mockResolvedValue(response);
    m.capabilities.mockResolvedValue(permissions);
    m.list.mockResolvedValue({ items: [] });
    m.read.mockRejectedValue(noMenu);
});
afterEach(() => { cleanup(); vi.resetAllMocks(); sessionStorage.clear(); });

function fillBusiness() {
    fireEvent.change(screen.getByPlaceholderText("e.g. Colombian Café"), { target: { value: "Cafe test" } });
    fireEvent.click(screen.getByRole("button", { name: "Choose test location" }));
    fireEvent.click(screen.getByRole("button", { name: "Choose test image" }));
}

it("only shows optional offer preparation for eligible categories and registers without offers", async () => {
    render(<BusinessForm />);
    fillBusiness();
    fireEvent.click(screen.getByRole("button", { name: "Bakery category" }));
    expect(screen.queryByRole("button", { name: "Manage Menu" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Café category" }));
    expect(screen.getByRole("button", { name: "Manage Menu" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Create Business" }));
    await waitFor(() => expect(m.push).toHaveBeenCalledWith("/"));
    expect(m.create).toHaveBeenCalledTimes(1);
    expect(m.capabilities).not.toHaveBeenCalled();
    expect(m.save).not.toHaveBeenCalled();
});

it("keeps a partial save pending and retries only the promotion with the same idempotency key", async () => {
    m.save.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error("lost response")).mockResolvedValueOnce({});
    render(<BusinessForm />);
    fillBusiness();
    fireEvent.click(screen.getByRole("button", { name: "Café category" }));
    fireEvent.click(screen.getByRole("button", { name: "Manage Menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Add section" }));
    fireEvent.click(screen.getByRole("button", { name: "New Happy Hour" }));
    fireEvent.click(screen.getByRole("button", { name: "Create Business" }));
    await screen.findByText("Business registered. Offer drafts are tracked separately below.");
    await waitFor(() => expect(m.save).toHaveBeenCalledTimes(2));
    expect(m.save.mock.calls[0][0]).toBe(id);
    const promotionKey = m.save.mock.calls[1][4];
    const retry = screen.getByRole("button", { name: "Retry pending drafts" });
    await waitFor(() => expect(retry).toBeEnabled());
    fireEvent.click(retry);
    await waitFor(() => expect(m.save).toHaveBeenCalledTimes(3));
    expect(m.save.mock.calls[2][4]).toBe(promotionKey);
    expect(m.save.mock.calls[2][2]).toEqual(m.save.mock.calls[1][2]);
    expect(m.create).toHaveBeenCalledTimes(1);
    expect(m.push).not.toHaveBeenCalled();
});

it("preserves pending input across navigation when permissions deny draft persistence", async () => {
    m.capabilities.mockResolvedValue({ ...permissions, draftManagement: false });
    const first = render(<BusinessForm />);
    fillBusiness();
    fireEvent.click(screen.getByRole("button", { name: "Café category" }));
    fireEvent.click(screen.getByRole("button", { name: "New Happy Hour" }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Saved in this tab" } });
    fireEvent.click(screen.getByRole("button", { name: "Create Business" }));
    await screen.findByText("Offer management is currently unavailable for this business.");
    first.unmount();
    render(<BusinessForm />);
    expect(screen.getByDisplayValue("Saved in this tab")).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry pending drafts" })).toBeEnabled();
    expect(m.save).not.toHaveBeenCalled();
    expect(m.create).toHaveBeenCalledTimes(1);
});

it("reconciles an already-committed menu after a lost response without overwriting it", async () => {
    m.save.mockRejectedValueOnce(new Error("lost response")).mockRejectedValueOnce({ isAxiosError: true, response: { status: 412 } });
    render(<BusinessForm />);
    fillBusiness();
    fireEvent.click(screen.getByRole("button", { name: "Café category" }));
    fireEvent.click(screen.getByRole("button", { name: "Manage Menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Add section" }));
    fireEvent.click(screen.getByRole("button", { name: "Create Business" }));
    const retry = await screen.findByRole("button", { name: "Retry pending drafts" });
    await waitFor(() => expect(retry).toBeEnabled());
    const draft = m.save.mock.calls[0][2];
    m.read.mockResolvedValueOnce({ businessId: id, revision: 1, state: "draft", hidden: false, draft });
    fireEvent.click(retry);
    await screen.findByText("Draft saved");
    expect(m.read).toHaveBeenCalledWith(id, { kind: "menu" });
    expect(m.save.mock.calls.every((call) => call[3] === undefined)).toBe(true);
    expect(m.create).toHaveBeenCalledTimes(1);
});

it("loads existing offers and keeps Business edits independent from offer writes", async () => {
    m.read.mockResolvedValue({ businessId: id, revision: 3, state: "draft", hidden: false,
        draft: { sections: [{ id: "food", name: "Original section", items: [] }], attachments: [] },
    });
    m.list.mockResolvedValue({ items: [{ id: "promotion", state: "draft", hidden: false, draft: { title: "Existing happy hour" } }] });
    render(<BusinessForm initialBusiness={business} />);
    expect(await screen.findByDisplayValue("Original section")).toBeVisible();
    expect(await screen.findByRole("button", { name: /Existing happy hour/ })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Save Business changes" }));
    await screen.findByText("Business information saved");
    expect(m.update).toHaveBeenCalledTimes(1);
    expect(m.save).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue("Original section")).toBeVisible();
});
