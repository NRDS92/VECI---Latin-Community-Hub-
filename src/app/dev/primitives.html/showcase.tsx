"use client";

import { useState } from "react";
import { ArrowRight, Bookmark, Plus } from "lucide-react";
import { Button } from "@/components/ui/primitives/Button";
import { IconButton } from "@/components/ui/primitives/IconButton";
import { Text } from "@/components/ui/primitives/Text";
import styles from "./showcase.module.css";

const copy = {
  en: { title: "Core primitives", summary: "A local preview of typography, button variants and icon actions.",
    theme: "Theme", light: "Light", dark: "Dark", language: "Language", typography: "Typography",
    heading: "Explore your neighborhood", body: "Find local events and places worth sharing.",
    metadata: "Updated today · 3 recommendations", buttons: "Buttons", primary: "View details",
    secondary: "Save for later", ghost: "See more", disabled: "Unavailable", loading: "Saving",
    icons: "Icon buttons", add: "Add item", bookmark: "Bookmark item", count: "Actions" },
  de: { title: "UI-Grundelemente", summary: "Lokale Vorschau für Schrift, Schaltflächen und Symbolaktionen.",
    theme: "Darstellung", light: "Hell", dark: "Dunkel", language: "Sprache", typography: "Typografie",
    heading: "Entdecke deine Nachbarschaft", body: "Finde Veranstaltungen und Orte, die du weiterempfehlen möchtest.",
    metadata: "Heute aktualisiert · 3 Empfehlungen", buttons: "Schaltflächen", primary: "Details ansehen",
    secondary: "Für später speichern", ghost: "Mehr anzeigen", disabled: "Nicht verfügbar", loading: "Wird gespeichert",
    icons: "Symbolschaltflächen", add: "Eintrag hinzufügen", bookmark: "Eintrag merken", count: "Aktionen" },
  es: { title: "Componentes básicos", summary: "Vista previa local de tipografía, botones y acciones con iconos.",
    theme: "Tema", light: "Claro", dark: "Oscuro", language: "Idioma", typography: "Tipografía",
    heading: "Descubre tu barrio", body: "Encuentra eventos y lugares que merecen compartirse.",
    metadata: "Actualizado hoy · 3 recomendaciones", buttons: "Botones", primary: "Ver detalles",
    secondary: "Guardar para después", ghost: "Ver más", disabled: "No disponible", loading: "Guardando",
    icons: "Botones con icono", add: "Añadir elemento", bookmark: "Marcar elemento", count: "Acciones" },
} as const;

export function Showcase({ lang, theme }: { lang: keyof typeof copy; theme: "light" | "dark" }) {
  const t = copy[lang];
  const [count, setCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const increment = () => setCount(previous => previous + 1);
  return (
    <main className={styles.page} data-veci-theme={theme} lang={lang}>
      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.links}>
            <nav aria-label={t.theme}>
              <a href={`?theme=light&lang=${lang}`} aria-current={theme === "light" ? "page" : undefined}>{t.light}</a>
              <a href={`?theme=dark&lang=${lang}`} aria-current={theme === "dark" ? "page" : undefined}>{t.dark}</a>
            </nav>
            <nav aria-label={t.language}>
              <a lang="en" href={`?theme=${theme}&lang=en`} aria-current={lang === "en" ? "page" : undefined}>English</a>
              <a lang="de" href={`?theme=${theme}&lang=de`} aria-current={lang === "de" ? "page" : undefined}>Deutsch</a>
              <a lang="es" href={`?theme=${theme}&lang=es`} aria-current={lang === "es" ? "page" : undefined}>Español</a>
            </nav>
          </div>
          <Text as="h1" variant="display">{t.title}</Text>
          <Text as="p" tone="muted">{t.summary}</Text>
        </header>
        <div className={styles.grid}>
          <section className={styles.panel} aria-labelledby="sample-type">
            <Text as="h2" id="sample-type" variant="heading" size="sm">{t.typography}</Text>
            <div className={styles.sample}>
              <Text as="h3" variant="heading" size="lg">{t.heading}</Text>
              <Text as="p">{t.body}</Text>
              <Text as="p" variant="metadata" tone="muted">{t.metadata}</Text>
            </div>
          </section>
          <section className={styles.panel} aria-labelledby="sample-actions">
            <Text as="h2" id="sample-actions" variant="heading" size="sm">{t.buttons}</Text>
            <div className={styles.controls}>
              <Button leadingIcon={<ArrowRight />} onClick={increment}>{t.primary}</Button>
              <Button variant="secondary" size="lg" onClick={increment}>{t.secondary}</Button>
              <Button variant="ghost" size="sm" onClick={increment}>{t.ghost}</Button>
              <Button disabled onClick={increment}>{t.disabled}</Button>
              <Button loading onClick={increment}>{t.loading}</Button>
            </div>
            <Text as="h3" variant="heading" size="sm">{t.icons}</Text>
            <div className={styles.controls}>
              <IconButton icon={<Plus />} variant="secondary" label={t.add} onClick={increment} />
              <IconButton icon={<Bookmark />} label={t.bookmark} pressed={saved} onClick={() => setSaved(!saved)} />
            </div>
            <Text variant="metadata" tone="muted" role="status">{t.count}: {count}</Text>
          </section>
        </div>
      </div>
    </main>
  );
}
