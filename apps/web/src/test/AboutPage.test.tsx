import { cleanup, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import AboutPage, { generateMetadata } from "@/app/[locale]/about/page";
import sitemap from "@/app/sitemap";
import de from "@/messages/de.json";
import en from "@/messages/en.json";
import es from "@/messages/es.json";

vi.mock("../../public/logoVeci.webp", () => ({
  default: { src: "/logoVeci.webp", width: 256, height: 128 },
}));
vi.mock("../../public/heroImg4.webp", () => ({
  default: { src: "/heroImg4.webp", width: 1833, height: 858 },
}));
vi.mock("../../public/heroImg2.webp", () => ({
  default: { src: "/heroImg2.webp", width: 1983, height: 793 },
}));

vi.mock("@/components/auth/AuthProvider", () => ({
  useAuth: () => ({ isAuthenticated: auth.signedIn }),
}));

const auth = vi.hoisted(() => ({ signedIn: false }));
const localeState = vi.hoisted(() => ({ active: "en" as "es" | "en" | "de" }));
const messages = { de, en, es };

vi.mock("next-intl/server", async (importOriginal) => {
  const { createTranslator } = await import("next-intl");
  return {
    ...await importOriginal<typeof import("next-intl/server")>(),
    setRequestLocale: (locale: keyof typeof messages) => { localeState.active = locale; },
    getTranslations: (input: "About" | { locale: keyof typeof messages; namespace: "About" }) => {
      const current = typeof input === "string" ? localeState.active : input.locale;
      return createTranslator({ locale: current, messages: messages[current], namespace: "About" });
    },
  };
});

afterEach(() => {
  cleanup();
  auth.signedIn = false;
});

const locales = ["es", "en", "de"] as const;

async function renderAbout(locale: (typeof locales)[number]) {
  const props = { params: Promise.resolve({ locale }) };
  render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {await AboutPage(props)}
    </NextIntlClientProvider>,
  );
}

describe("About VECI", () => {
  it.each(locales)("renders the %s story and localized links", async (locale) => {
    await renderAbout(locale);
    const text = messages[locale].About;
    expect(screen.getByRole("heading", { name: text.hero.title, level: 1 })).toBeVisible();
    expect(screen.getByRole("heading", { name: text.founder.title })).toBeVisible();
    expect(screen.getByRole("link", { name: text.hero.history })).toHaveAttribute("href", "#history");
    expect(screen.getByRole("region", { name: text.history.title })).toHaveAttribute("id", "history");

    const features = within(screen.getByRole("region", { name: text.ecosystem.title }));
    expect(features.getByRole("link", { name: text.ecosystem.freelancers.title }))
      .toHaveAttribute("href", `/${locale}?discover=freelancers#discovery`);
    expect(features.getByRole("link", { name: text.ecosystem.events.title })).toHaveAttribute("href", `/${locale}/events`);
    expect(features.getByRole("link", { name: text.ecosystem.business.title })).toHaveAttribute("href", `/${locale}/business`);
    expect(features.getByRole("link", { name: text.ecosystem.communities.title })).toHaveAttribute("href", `/${locale}/communities`);
    expect(screen.getByRole("link", { name: text.cta.join })).toHaveAttribute("href", `/${locale}/register`);
    expect(screen.getByRole("link", { name: text.cta.explore })).toHaveAttribute("href", `/${locale}/communities`);
  });

  it("routes both join links to My Communities for signed-in users", async () => {
    auth.signedIn = true;
    await renderAbout("en");
    const links = screen.getAllByRole("link", { name: en.About.cta.member });
    expect(links).toHaveLength(2);
    for (const link of links) expect(link).toHaveAttribute("href", "/en/user/myCommunities");
  });

  it("uses the same localized URLs for metadata and the Web sitemap", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "de" }) });
    expect(metadata.alternates?.canonical).toBe("https://www.veci-latin.com/de/about");
    expect(metadata.openGraph?.description).toBe(de.About.hero.description);
    expect(sitemap().map((entry) => entry.url)).toEqual(
      locales.map((locale) => `https://www.veci-latin.com/${locale}/about`),
    );
  });
});
