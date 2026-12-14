import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MenuPresentation, PromotionPresentation } from "@/features/business/OfferPresentation";
import OwnerBusinessOfferPreview from "@/features/business/OwnerBusinessOfferPreview";
import { readPublicMenu, readPublicPromotions } from "@/features/business/public-offers";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), owned: vi.fn(), read: vi.fn(), list: vi.fn() }));
vi.mock("next-intl", () => ({ useLocale: () => "en" }));
vi.mock("@/i18n/navigation", () => ({
    Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: mocks.auth }));
vi.mock("@/features/account/favorites/useMyBusinesses", () => ({ useMyBusinesses: mocks.owned }));
vi.mock("@/features/business/OwnerOfferNavigation", () => ({ default: () => null }));
vi.mock("@/features/business/owner-offers", () => ({
    eligibleForOffers: () => true,
    listPromotions: mocks.list, readOffer: mocks.read,
}));

const id = "000000000000000000000001";
const menu = { sections: [{ id: "food", name: "Food", items: [
    { id: "first", name: "First dish", description: "Seasonal", availability: "available" as const, price: { minorUnits: 0, currency: "EUR" as const } },
    { id: "second", name: "Second dish", availability: "unavailable" as const },
] }], attachments: [{ id: "menu", title: "Original card", kind: "external" as const, url: "https://example.test/menu" }] };

afterEach(() => { cleanup(); vi.resetAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it("preserves item order, zero prices, availability and external URLs", () => {
    render(<MenuPresentation menu={menu} locale="en" />);
    expect(screen.getAllByRole("listitem").slice(0, 2).map(item => item.textContent)).toEqual([
        "First dishSeasonalAvailable€0.00", "Second dishUnavailable",
    ]);
    expect(screen.getByRole("link", { name: /Original card/ })).toHaveAttribute("href", "https://example.test/menu");
});

it("renders authoritative upcoming status, overnight schedule, validity and terms", () => {
    render(<PromotionPresentation locale="en" promotions={[{
        id, draft: { type: "happy_hour", title: "Late night", terms: "At the bar", schedule: {
            weekdays: ["saturday"], startLocal: "23:00", endLocal: "01:00", validFrom: "2026-12-01",
        } },
        availability: { state: "upcoming", startsAt: "2026-12-19T22:00:00.000Z",
            endsAt: "2026-12-20T00:00:00.000Z", nextTransitionAt: "2026-12-19T22:00:00.000Z" },
    }]} />);
    expect(screen.getByText("Upcoming")).toBeInTheDocument();
    expect(screen.getByText("Ends the following day.")).toBeInTheDocument();
    expect(screen.getByText("At the bar")).toBeInTheDocument();
    expect(screen.getByText("Dec 1, 2026")).toBeInTheDocument();
});

it("keeps gated public offer reads anonymous and independent of owner auth", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://example.test/api/v1");
    const fetch = vi.fn().mockImplementation(async () => Response.json({ code: "BUSINESS_OFFER_DISABLED" }, { status: 403 }));
    vi.stubGlobal("fetch", fetch);
    const signal = new AbortController().signal;
    expect(await readPublicMenu(id, signal)).toBeNull();
    expect(await readPublicPromotions(id, signal)).toEqual([]);
    expect(fetch).toHaveBeenCalledWith("https://example.test/api/v1/public/businesses/" + id + "/menu", {
        credentials: "omit", cache: "no-store", signal,
    });
});

it("does not fetch private drafts for signed-out or non-owning viewers", () => {
    mocks.auth.mockReturnValue({ user: null, loading: false });
    const view = render(<OwnerBusinessOfferPreview businessId={id} />);
    expect(mocks.owned).not.toHaveBeenCalled();
    mocks.auth.mockReturnValue({ user: { _id: "other" }, loading: false });
    mocks.owned.mockReturnValue({ businesses: [], loading: false });
    view.rerender(<OwnerBusinessOfferPreview businessId={id} />);
    expect(mocks.read).not.toHaveBeenCalled();
    expect(mocks.list).not.toHaveBeenCalled();
});

it("shows saved drafts to the owning account and removes them on sign-out", async () => {
    mocks.auth.mockReturnValue({ user: { _id: "owner" }, loading: false });
    mocks.owned.mockReturnValue({ businesses: [{ _id: id, name: "Owner cafe", category: "food",
        images: {}, verification: { status: "unverified" },
    }], loading: false });
    mocks.read.mockResolvedValue({ state: "draft", draft: menu });
    mocks.list.mockResolvedValue({ items: [{ id, state: "draft", draft: { type: "happy_hour", title: "My private offer" } }] });
    const view = render(<OwnerBusinessOfferPreview businessId={id} />);
    expect(await screen.findByText("Private draft preview")).toBeInTheDocument();
    expect(await screen.findByText("My private offer")).toBeInTheDocument();
    expect(screen.getByText("First dish")).toBeInTheDocument();
    mocks.auth.mockReturnValue({ user: null, loading: false });
    view.rerender(<OwnerBusinessOfferPreview businessId={id} />);
    expect(screen.queryByText("My private offer")).toBeNull();
});
