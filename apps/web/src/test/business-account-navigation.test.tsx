import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import Navbar from "@/components/layout/navbar/Navbar";
import es from "@/messages/es.json";
import en from "@/messages/en.json";
import de from "@/messages/de.json";

const navigation = vi.hoisted(() => ({ push: vi.fn(), pathname: "/es/profile" }));

vi.mock("next/navigation", async importOriginal => ({
    ...await importOriginal<typeof import("next/navigation")>(),
    usePathname: () => navigation.pathname,
    useParams: () => ({}),
    useRouter: () => ({ push: navigation.push, replace: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("@/components/auth/AuthProvider", () => ({
    useAuth: () => ({
        user: { _id: "test-owner", name: "Account Owner" },
        loading: false, isAuthenticated: true, logout: vi.fn(),
    }),
}));
vi.mock("@/components/community/CommunityInboxBell", () => ({ default: () => null }));

afterEach(() => {
    cleanup();
    navigation.push.mockClear();
});

it.each([{ locale: "es", messages: es }, { locale: "en", messages: en }, { locale: "de", messages: de }])(
    "uses the localized My Businesses App Router page from both account menus in $locale",
    ({ locale, messages }) => {
        navigation.pathname = "/" + locale + "/profile";
        render(<NextIntlClientProvider locale={locale} messages={messages} timeZone="Europe/Berlin">
            <Navbar />
        </NextIntlClientProvider>);

        fireEvent.click(screen.getByRole("button", { name: /Account Owner/ }));
        fireEvent.click(screen.getByRole("button", { name: messages.Navbar.myBusinesses }));
        expect(navigation.push.mock.lastCall?.[0]).toBe("/" + locale + "/user/myBusiness");

        navigation.push.mockClear();
        fireEvent.click(screen.getByRole("button", { name: messages.Navbar.toggleMenu }));
        fireEvent.click(screen.getByRole("button", { name: messages.Navbar.myBusinesses }));
        expect(navigation.push.mock.lastCall?.[0]).toBe("/" + locale + "/user/myBusiness");
    },
);
