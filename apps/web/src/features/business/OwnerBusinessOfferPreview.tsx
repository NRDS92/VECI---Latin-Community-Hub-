"use client";

import { isAxiosError } from "axios";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import BusinessHero from "@/components/business/businessPublicPage/BusinessHero";
import { useMyBusinesses } from "@/features/account/favorites/useMyBusinesses";
import { Link } from "@/i18n/navigation";
import { MenuPresentation, PromotionPresentation } from "./OfferPresentation";
import OwnerOfferNavigation from "./OwnerOfferNavigation";
import { offerLabels } from "./owner-offer-labels";
import { eligibleForOffers, listPromotions, readOffer, type Menu, type Promotion } from "./owner-offers";

export function BusinessOwnerPreviewLink({ businessId }: { businessId: string }) {
    const { user, loading } = useAuth();
    if (loading || !user) return null;
    return <OwnedLink key={user._id + ":" + businessId} businessId={businessId} />;
}

function OwnedLink({ businessId }: { businessId: string }) {
    const t = offerLabels(useLocale());
    const { businesses } = useMyBusinesses();
    const business = businesses.find(item => item._id === businessId);
    if (!business || !eligibleForOffers(business)) return null;
    return <Link className="text-sm text-veci-text underline" href={"/user/myBusiness/" + businessId + "/offers/preview"}>{t.preview}</Link>;
}

export default function OwnerBusinessOfferPreview({ businessId }: { businessId: string }) {
    const { user, loading } = useAuth();
    const t = offerLabels(useLocale());
    if (loading) return <p role="status">{t.loading}</p>;
    if (!user) return <p>{t.disabled} <Link className="underline" href="/login">{t.signIn}</Link></p>;
    return <OwnedPreviewProfile key={user._id + ":" + businessId} businessId={businessId} />;
}

function OwnedPreviewProfile({ businessId }: { businessId: string }) {
    const locale = useLocale();
    const t = offerLabels(locale);
    const { businesses, loading, error, refetch } = useMyBusinesses();
    const business = businesses.find(item => item._id === businessId);
    if (loading) return <p role="status">{t.loading}</p>;
    if (error) return <p role="alert">{t.error} <button type="button" className="underline" onClick={() => void refetch()}>{t.retry}</button></p>;
    if (!business || !eligibleForOffers(business)) return <p>{t.disabled}</p>;
    return <div className="space-y-6">
        <BusinessHero name={business.name} category={business.category} subCategory={business.subCategory}
            image={business.images.profile} coverImage={business.images.cover} verified={business.verification.status === "verified"} />
        <Link href="/user/myBusiness" className="underline">{t.back}</Link>
        <OwnerOfferNavigation business={business} preview t={t} />
        <section className="space-y-2 rounded-2xl border border-veci-border bg-veci-surface p-4">
            <h1 className="text-2xl font-semibold">{t.preview}</h1>
            <p className="text-veci-muted">{t.previewNotice}</p>
        </section>
        <SavedDrafts businessId={businessId} locale={locale} />
    </div>;
}

async function savedPromotions(businessId: string, signal: AbortSignal) {
    const items: Promotion[] = [];
    const seen = new Set<string>();
    let cursor: string | undefined;
    do {
        const page = await listPromotions(businessId, cursor, signal);
        items.push(...page.items.filter(item => item.state !== "removed"));
        cursor = page.nextCursor;
        if (cursor && seen.has(cursor)) throw new Error("Repeated promotion cursor.");
        if (cursor) seen.add(cursor);
    } while (cursor);
    return items;
}

function SavedDrafts({ businessId, locale }: { businessId: string; locale: string }) {
    const t = offerLabels(locale);
    const [menu, setMenu] = useState<Menu | null | "error">();
    const [promotions, setPromotions] = useState<Promotion[] | "error">();
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        readOffer(businessId, { kind: "menu" }, controller.signal).then(
            value => { if (!controller.signal.aborted && !("id" in value)) {
                setMenu(value.state === "removed" ? null : value);
            } },
            error => {
                if (controller.signal.aborted) return;
                setMenu(isAxiosError(error) && error.response?.status === 404 ? null : "error");
            },
        );
        savedPromotions(businessId, controller.signal).then(
            value => { if (!controller.signal.aborted) setPromotions(value); },
            () => { if (!controller.signal.aborted) setPromotions("error"); },
        );
        return () => controller.abort();
    }, [businessId, attempt]);

    return <div className="space-y-4">
        {(menu === undefined || promotions === undefined) && <p role="status">{t.loading}</p>}
        {(menu === "error" || promotions === "error") && <p role="alert">{t.error} <button type="button" className="underline" onClick={() => {
            if (menu === "error") setMenu(undefined);
            if (promotions === "error") setPromotions(undefined);
            setAttempt(value => value + 1);
        }}>{t.retry}</button></p>}
        {menu === null && <p>{t.emptyMenu}</p>}
        {menu && menu !== "error" && <MenuPresentation menu={menu.draft} locale={locale} />}
        {Array.isArray(promotions) && (promotions.length === 0 ? <p>{t.empty}</p> :
            <PromotionPresentation locale={locale} promotions={promotions.map(item => ({
                id: item.id, draft: item.draft, state: t.draft,
            }))} />)}
    </div>;
}
