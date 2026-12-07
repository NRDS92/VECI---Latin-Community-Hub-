import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowDown, ArrowUpRight, BriefcaseBusiness, CalendarDays, Check,
  Code2, Compass, Eye, Globe2, HandHeart, HeartHandshake, Lightbulb, PawPrint,
  Rocket, Store, Target, Users,
} from "lucide-react";
import AboutJoinLink from "@/components/about/AboutJoinLink";
import styles from "@/components/about/About.module.css";
import { aboutLanguages, aboutUrl } from "@/features/about/seo";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import heroFallback from "../../../../public/heroImg4.webp";
import founderFallback from "../../../../public/logoVeci.webp";
import sunsetFallback from "../../../../public/heroImg2.webp";

type AboutProps = { params: Promise<{ locale: string }> };
const imageSlots = { hero: heroFallback, founder: founderFallback, finale: sunsetFallback };
const purpose = [["objective", Target], ["vision", Eye], ["mission", Compass]] as const;
const timeline = [
  ["idea", Lightbulb], ["development", Code2], ["community", Users],
  ["present", Globe2], ["future", Rocket],
] as const;
const ecosystem = [
  ["events", CalendarDays, "/events"],
  ["business", Store, "/business"],
  ["freelancers", BriefcaseBusiness, "/?discover=freelancers#discovery"],
  ["communities", Users, "/communities"],
] as const;
const values = [["advantages", Compass], ["potential", Rocket], ["community", HeartHandshake]] as const;

export async function generateMetadata({ params }: AboutProps): Promise<Metadata> {
  const { locale } = await params;
  if (!routing.locales.some((supported) => supported === locale)) notFound();
  const t = await getTranslations({ locale, namespace: "About" });
  const title = t("seo.title");
  const description = t("hero.description");
  const url = aboutUrl(locale);

  return {
    title,
    description,
    alternates: { canonical: url, languages: aboutLanguages },
    openGraph: {
      type: "website", siteName: "VECI", title, description, url,
      locale: { es: "es_ES", en: "en_GB", de: "de_DE" }[locale],
      images: [{ url: new URL(imageSlots.hero.src, url).href, alt: t("hero.imageAlt") }],
    },
  };
}

export default async function AboutPage({ params }: AboutProps) {
  const { locale } = await params;
  if (!routing.locales.some((supported) => supported === locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("About");
  const join = t("cta.member");

  return (
    <main className={styles.page} lang={locale}>
      <section className={styles.hero} aria-labelledby="about-title">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>{t("hero.eyebrow")}</p>
          <h1 id="about-title">{t("hero.title")}</h1>
          <p className={styles.intro}>{t("hero.description")}</p>
          <div className={styles.actions}>
            <AboutJoinLink guest={t("hero.join")} member={join} />
            <a className={styles.secondary} href="#history">
              {t("hero.history")} <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className={styles.heroArt}>
          <Image src={imageSlots.hero} alt={t("hero.imageAlt")} fill preload sizes="(max-width: 760px) 100vw, 55vw" />
        </div>
      </section>

      <section className={styles.purpose} aria-label={t("purpose.label")}>
        {purpose.map(([key, Icon]) => (
          <article className={styles.card} key={key}>
            <span className={styles.icon}><Icon size={22} aria-hidden="true" /></span>
            <h2>{t(`purpose.${key}.title`)}</h2>
            <p>{t(`purpose.${key}.text`)}</p>
          </article>
        ))}
      </section>

      <section id="history" className={styles.history} aria-labelledby="history-title">
        <div className={styles.sectionIntro}>
          <h2 id="history-title">{t("history.title")}</h2>
          <p>{t("history.first")}</p>
          <p>{t("history.second")}</p>
          <p><strong>{t("history.third")}</strong></p>
        </div>
        <ol className={styles.timeline}>
          {timeline.map(([key, Icon]) => (
            <li key={key}>
              <span className={styles.icon}><Icon size={22} aria-hidden="true" /></span>
              <h3>{t(`timeline.${key}.title`)}</h3>
              <p>{t(`timeline.${key}.text`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.founder} aria-labelledby="founder-title">
        <figure className={styles.founderArt}>
          <Image src={imageSlots.founder} alt={t("founder.imageAlt")} sizes="(max-width: 760px) 50vw, 24vw" />
          <figcaption><PawPrint size={17} aria-hidden="true" />{t("founder.milo")}</figcaption>
        </figure>
        <div className={styles.founderCopy}>
          <h2 id="founder-title">{t("founder.title")}</h2>
          {(["first", "second", "third", "fourth"] as const).map((key) => (
            <p key={key}>{t(`founder.${key}`)}</p>
          ))}
          <h3>{t("founder.why")}</h3>
          <ul className={styles.checklist}>
            {([0, 1, 2, 3] as const).map((index) => (
              <li key={index}><Check size={17} aria-hidden="true" /><span>{t(`founder.reasons.${index}`)}</span></li>
            ))}
          </ul>
          <a className={styles.textLink} href="https://ndrsdeveloper.com">
            {t("founder.portfolio")} <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </section>

      <section className={styles.ecosystem} aria-labelledby="ecosystem-title">
        <h2 id="ecosystem-title">{t("ecosystem.title")}</h2>
        <div className={styles.features}>
          {ecosystem.map(([key, Icon, href]) => (
            <article key={key} className={styles.feature} data-feature={key}>
              <span className={styles.icon}><Icon size={23} aria-hidden="true" /></span>
              <h3><Link href={href}>{t(`ecosystem.${key}.title`)} <ArrowUpRight size={16} aria-hidden="true" /></Link></h3>
              <p>{t(`ecosystem.${key}.text`)}</p>
            </article>
          ))}
        </div>
      </section>

      <div className={styles.values}>
        {values.map(([key, Icon]) => (
          <section className={styles.card} key={key} aria-labelledby={`about-${key}`}>
            <span className={styles.icon}><Icon size={22} aria-hidden="true" /></span>
            <h2 id={`about-${key}`}>{t(`values.${key}.title`)}</h2>
            <ul className={styles.checklist}>
              {([0, 1, 2, 3, 4] as const).map((index) => (
                <li key={index}><Check size={17} aria-hidden="true" /><span>{t(`values.${key}.items.${index}`)}</span></li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section className={styles.finale} aria-labelledby="finale-title">
        <div className={styles.finaleArt}>
          <Image src={imageSlots.finale} alt={t("cta.imageAlt")} fill sizes="(max-width: 760px) 100vw, 55vw" />
        </div>
        <div className={styles.finaleCopy}>
          <HandHeart size={30} aria-hidden="true" />
          <h2 id="finale-title">{t("cta.title")}</h2>
          <p>{t("cta.description")}</p>
          <div className={styles.actions}>
            <AboutJoinLink guest={t("cta.join")} member={join} />
            <Link className={styles.secondary} href="/communities">{t("cta.explore")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
