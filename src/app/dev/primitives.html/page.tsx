import { notFound } from "next/navigation";
import { Showcase } from "./showcase";
import "./theme.css";

export default async function PrimitivesPage({ searchParams }: {
  searchParams: Promise<{ lang?: string; theme?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { lang, theme } = await searchParams;
  return <Showcase lang={lang === "de" || lang === "es" ? lang : "en"}
    theme={theme === "dark" ? "dark" : "light"} />;
}
