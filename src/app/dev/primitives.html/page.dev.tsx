import { Showcase } from "./showcase";
import "./theme.css";

export default async function PrimitivesPage({ searchParams }: {
  searchParams: Promise<{ lang?: string; theme?: string }>;
}) {
  const { lang, theme } = await searchParams;
  return <Showcase lang={lang === "de" || lang === "es" ? lang : "en"}
    theme={theme === "dark" ? "dark" : "light"} />;
}
