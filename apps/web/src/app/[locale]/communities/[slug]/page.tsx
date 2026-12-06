import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { connection } from "next/server";
import { cache } from "react";
import CommunityProfile from "@/components/community/CommunityProfile";
import { getPublicCommunityContentBySlug, getPublicCommunityEvents } from "@/lib/api/public-content";

const getRequestTimestamp = cache(async () => {
    await connection();
    return Date.now();
});

type CommunityPageProps = { params: Promise<{ locale: string; slug: string }>; searchParams?: Promise<{ publication?: string | string[] }> };

export async function generateMetadata({ params }: CommunityPageProps): Promise<Metadata> {
    const { locale, slug } = await params;
    const t = await getTranslations({ locale, namespace: "CommunityDiscover" });
    const content = await getPublicCommunityContentBySlug(slug);
    if (!content) return { title: t("notFound") + " | VECI", robots: { index: false, follow: false } };
    const { publication, entity } = content;
    const title = publication.seoTitle || `${entity.name} | VECI`;
    const description = publication.seoDescription || entity.description || `Meet ${entity.name} on VECI.`;
    const canonical = publication.canonicalUrl || `https://veci-latin.com/communities/${entity.slug}`;
    const image = entity.images.cover || entity.images.profile;
    return {
        title, description, alternates: { canonical }, robots: { index: true, follow: true },
        openGraph: { title, description, url: canonical, type: "website", siteName: "VECI", ...(image ? { images: [{ url: image, alt: entity.name }] } : {}) },
        twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
    };
}

export default async function CommunityPage({ params, searchParams }: CommunityPageProps) {
    const { locale, slug } = await params;
    const t = await getTranslations({ locale, namespace: "CommunityDiscover" });
    const content = await getPublicCommunityContentBySlug(slug);
    if (!content) {
        return <main className="mx-auto min-h-screen max-w-4xl px-6 pb-16 pt-32"><h1 className="text-3xl font-bold">{t("notFound")}</h1><p className="mt-3 text-veci-muted">{t("notPublic")}</p></main>;
    }
    const { entity } = content;
    const now = await getRequestTimestamp();
    const publication = (await searchParams)?.publication;
    const focusedPost = typeof publication === "string" && /^[a-f0-9]{24}$/.test(publication) ? publication : undefined;
    let events = [] as Awaited<ReturnType<typeof getPublicCommunityEvents>>;
    let eventsUnavailable = false;
    try {
        events = await getPublicCommunityEvents(entity.id, 50, true);
    } catch (error) {
        console.error("Community event retrieval failed", error);
        eventsUnavailable = true;
    }
    return (
        <CommunityProfile community={entity} events={events} now={now} eventsError={eventsUnavailable} focusedPost={focusedPost} key={focusedPost} about={
            <div className="space-y-8">
                {entity.description ? <section className="space-y-2"><h2 className="text-xl font-semibold">{t("about")}</h2><p className="mt-3 whitespace-pre-line leading-7 text-veci-text">{entity.description}</p></section> : null}
                {entity.interests.length ? <section className="mt-8"><h2 className="text-xl font-semibold">{t("interests")}</h2><ul className="mt-3 flex flex-wrap gap-2">{entity.interests.map((interest) => <li key={interest} className="rounded-full bg-veci-subtle px-3 py-1 text-sm">{interest}</li>)}</ul></section> : null}
                {entity.images.gallery.length ? <section className="mt-8"><h2 className="text-xl font-semibold">{t("gallery")}</h2><ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">{entity.images.gallery.map((url) => <li key={url}><img src={url} alt="" className="h-48 w-full rounded-xl object-cover" loading="lazy" /></li>)}</ul></section> : null}
                {Object.values(entity.contact).some(Boolean) ? <section className="mt-8"><h2 className="text-xl font-semibold">{t("contact")}</h2><ul className="mt-3 space-y-2 text-veci-text">
                    {entity.contact.website ? <li><a className="text-veci-action hover:underline" href={entity.contact.website} target="_blank" rel="noreferrer">{t("website")}</a></li> : null}
                    {entity.contact.instagram ? <li><a className="text-veci-action hover:underline" href={`https://instagram.com/${entity.contact.instagram.replace(/^@/, "")}`} target="_blank" rel="noreferrer">Instagram</a></li> : null}
                    {entity.contact.whatsapp ? <li><a className="text-veci-action hover:underline" href={`https://wa.me/${entity.contact.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a></li> : null}
                    {entity.contact.email ? <li><a className="text-veci-action hover:underline" href={`mailto:${entity.contact.email}`}>{t("email")}</a></li> : null}
                </ul></section> : null}
            </div>
        } />
    );
}
