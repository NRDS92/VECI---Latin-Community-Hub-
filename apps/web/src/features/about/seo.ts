import { routing } from "@/i18n/routing";

const origin = "https://www.veci-latin.com";

export function aboutUrl(locale: string) {
  return `${origin}/${locale}/about`;
}

export const aboutLanguages = {
  es: aboutUrl("es"),
  en: aboutUrl("en"),
  de: aboutUrl("de"),
  "x-default": aboutUrl(routing.defaultLocale),
};
