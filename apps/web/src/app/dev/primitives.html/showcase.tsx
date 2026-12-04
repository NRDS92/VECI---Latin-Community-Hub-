"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Bookmark, Check, Plus } from "lucide-react";
import { Avatar } from "@/components/ui/primitives/Avatar";
import { Badge } from "@/components/ui/primitives/Badge";
import { Divider } from "@/components/ui/primitives/Divider";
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

const sampleCopy = {
  en: { badges: "Badges", avatars: "Avatars", separators: "Separators", before: "Meaningful section break",
    after: "Decorative rule", pending: "Loading portrait", missing: "Community member",
    failed: "Alex Rivera", failedState: "Image unavailable", submit: "Send preview", field: "Preview message", submissions: "Submissions",
    labels: ["Community", "Confirmed", "Capacity nearly reached", "Unavailable", "Schedule and accessibility information"] },
  de: { badges: "Statuskennzeichen", avatars: "Profilbilder", separators: "Trennlinien", before: "Inhaltlicher Abschnittswechsel",
    after: "Dekorative Linie", pending: "Profilbild wird geladen", missing: "Community-Mitglied",
    failed: "Alex Rivera", failedState: "Bild nicht verfügbar", submit: "Vorschau senden", field: "Vorschaunachricht", submissions: "Gesendet",
    labels: ["Community", "Bestätigt", "Kapazitätsgrenze fast erreicht", "Nicht verfügbar", "Informationen zum Zeitplan und zur Barrierefreiheit"] },
  es: { badges: "Insignias", avatars: "Avatares", separators: "Separadores", before: "Cambio de sección significativo",
    after: "Línea decorativa", pending: "Cargando retrato", missing: "Miembro de la comunidad",
    failed: "Alex Rivera", failedState: "Imagen no disponible", submit: "Enviar vista previa", field: "Mensaje de prueba", submissions: "Envíos",
    labels: ["Comunidad", "Confirmado", "Aforo casi completo", "No disponible", "Información sobre horarios y accesibilidad"] },
} as const;

const tones = ["neutral", "success", "warning", "error", "info"] as const;
const portrait = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#d9d6c7"/><path d="M7 64c2-15 12-24 25-24s23 9 25 24" fill="#5b6653"/><circle cx="32" cy="27" r="13" fill="#b78236"/><path d="M19 26c0-17 26-19 26 0-5-2-9-5-12-9-3 5-9 8-14 9" fill="#212721"/></svg>',
);

export function Showcase({ lang, theme }: { lang: keyof typeof copy; theme: "light" | "dark" }) {
  const t = copy[lang];
  const sample = sampleCopy[lang];
  const [submissions, setSubmissions] = useState(0);
  const [sending, setSending] = useState(false);
  useEffect(() => {
    if (!sending) return;
    const completion = window.setTimeout(() => setSending(false), 3500);
    return () => window.clearTimeout(completion);
  }, [sending]);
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
            <form className={styles.sample} onSubmit={event => {
              event.preventDefault();
              if (sending) return;
              setSubmissions(previous => previous + 1);
              setSending(true);
            }}>
              <label className={styles.sample}>
                <Text variant="control">{sample.field}</Text>
                <input className={styles.input} name="message" required defaultValue="VECI" />
              </label>
              <div className={styles.controls}>
                <Button type="submit" loading={sending}>{sample.submit}</Button>
                <Text variant="metadata" tone="muted" role="status">{sample.submissions}: {submissions}</Text>
              </div>
            </form>
          </section>
          <section className={styles.panel} aria-labelledby="sample-badges">
            <Text as="h2" id="sample-badges" variant="heading" size="sm">{sample.badges}</Text>
            <div className={styles.badges}>
              {tones.map((tone, index) => <Badge key={tone} tone={tone} label={sample.labels[index]}
                size={index % 2 === 0 ? "md" : "sm"} icon={tone === "success" ? <Check /> : undefined} />)}
            </div>
          </section>
          <section className={styles.panel} aria-labelledby="sample-avatars">
            <Text as="h2" id="sample-avatars" variant="heading" size="sm">{sample.avatars}</Text>
            <div className={styles.controls}>
              <figure className={styles.avatarExample}>
                <Avatar src={portrait} decorative size="lg" initials="LV" />
                <Text as="span" variant="metadata">Lucía Vega</Text>
              </figure>
              <figure className={styles.avatarExample}>
                <Avatar loading size="md" decorative />
                <Text variant="metadata">{sample.pending}</Text>
              </figure>
              <figure className={styles.avatarExample}>
                <Avatar size="sm" decorative />
                <Text variant="metadata">{sample.missing}</Text>
              </figure>
              <figure className={styles.avatarExample}>
                <Avatar src="data:image/png;base64,AAAA" size="md" initials="AR" label={sample.failed} />
                <Text variant="metadata">{sample.failedState}</Text>
              </figure>
            </div>
            <Text as="h3" variant="heading" size="sm">{sample.separators}</Text>
            <Text as="p" variant="metadata">{sample.before}</Text>
            <Divider />
            <Text as="p" variant="metadata">{sample.after}</Text>
            <Divider decorative />
          </section>
        </div>
      </div>
    </main>
  );
}
