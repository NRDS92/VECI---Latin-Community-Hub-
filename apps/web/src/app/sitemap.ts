import type { MetadataRoute } from "next";
import { aboutLanguages, aboutUrl } from "@/features/about/seo";
import { routing } from "@/i18n/routing";

export default function sitemap(): MetadataRoute.Sitemap {
  return routing.locales.map((locale) => ({
    url: aboutUrl(locale),
    alternates: { languages: aboutLanguages },
  }));
}
