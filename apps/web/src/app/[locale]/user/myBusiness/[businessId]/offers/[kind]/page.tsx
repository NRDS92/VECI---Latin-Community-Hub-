import { notFound } from "next/navigation";
import type { Metadata } from "next";
import OwnerBusinessOfferPreview from "@/features/business/OwnerBusinessOfferPreview";
import OwnerOffers from "@/features/business/OwnerOffers";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ businessId: string; kind: string }> }) {
    const { businessId, kind } = await params;
    if (!/^[a-f\d]{24}$/i.test(businessId) || !["menu", "happy-hours", "preview"].includes(kind)) notFound();
    if (kind === "preview") return <main className="mx-auto max-w-6xl px-4 pb-16 pt-32 text-veci-text sm:px-6 lg:px-8">
        <OwnerBusinessOfferPreview businessId={businessId} />
    </main>;
    return <OwnerOffers businessId={businessId} kind={kind === "menu" ? "menu" : "promotion"} />;
}
