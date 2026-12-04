import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { freelancerService } from "@/features/freelancers/freelancer.service";
import { getSafeInstagramUrl } from "@/features/freelancers/contact-links";

type FreelancerPageProps = { params: Promise<{ locale: string; slug: string }> };

async function load(slug: string) {
  try { return await freelancerService.publicBySlug(slug); } catch { return null; }
}

export async function generateMetadata({ params }: FreelancerPageProps): Promise<Metadata> {
  const { slug } = await params;
  const profile = await load(slug);
  if (!profile) return { title: "Profile not found | VECI", robots: { index: false, follow: false } };
  return { title: `${profile.displayName} | VECI`, description: profile.headline, openGraph: { title: profile.displayName, description: profile.headline, images: [{ url: profile.images.cover || profile.images.profile }] } };
}

export default async function PublicFreelancerPage({ params }: FreelancerPageProps) {
  const { locale, slug } = await params;
  const profile = await load(slug);
  if (!profile) notFound();
  const instagramUrl = getSafeInstagramUrl(profile.contact.instagram);
  const whatsappDigits = profile.contact.whatsapp?.replace(/\D/g, "");
  return <main className="min-h-screen bg-white text-gray-900">{profile.images.cover ? <img src={profile.images.cover} alt="" className="h-64 w-full object-cover md:h-80" /> : null}<article className="mx-auto max-w-5xl px-5 py-10"><Link href={`/${locale}`} className="text-sm text-orange-800 hover:underline">← Discover</Link><header className="mt-6 flex flex-wrap items-center gap-5"><img src={profile.images.profile} alt="" className="h-28 w-28 rounded-2xl object-cover" /><div><h1 className="text-4xl font-bold">{profile.displayName}</h1><p className="mt-2 text-gray-600">{profile.headline} · {profile.cityId}, {profile.country}</p></div></header><p className="mt-8 whitespace-pre-line leading-7 text-gray-700">{profile.description}</p>{profile.services.length ? <section className="mt-8"><h2 className="text-xl font-semibold">Services</h2><ul className="mt-3 flex flex-wrap gap-2">{profile.services.map((service) => <li key={service} className="rounded-full bg-gray-100 px-3 py-1 text-sm">{service}</li>)}</ul></section> : null}{profile.specialties.length ? <section className="mt-8"><h2 className="text-xl font-semibold">Specialties</h2><p className="mt-2 text-gray-700">{profile.specialties.join(" · ")}</p></section> : null}{profile.images.gallery.length ? <section className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">{profile.images.gallery.map((image) => <img key={image} src={image} alt="" className="h-48 w-full rounded-xl object-cover" loading="lazy" />)}</section> : null}<section className="mt-8 flex flex-wrap gap-3">{whatsappDigits ? <a className="rounded-lg bg-green-700 px-4 py-2 font-semibold text-white" href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer">WhatsApp</a> : null}{profile.contact.email ? <a className="rounded-lg border px-4 py-2 font-semibold" href={`mailto:${profile.contact.email}`}>Email</a> : null}{profile.contact.website ? <a className="rounded-lg border px-4 py-2 font-semibold" href={profile.contact.website} target="_blank" rel="noreferrer">Website</a> : null}{instagramUrl ? <a className="rounded-lg border px-4 py-2 font-semibold" href={instagramUrl} target="_blank" rel="noreferrer">Instagram</a> : null}</section></article></main>;
}
