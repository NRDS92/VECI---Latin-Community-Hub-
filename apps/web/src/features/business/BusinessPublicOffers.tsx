"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { MenuPresentation, PromotionPresentation } from "./OfferPresentation";
import { offerLabels } from "./owner-offer-labels";
import { eligibleForOffers } from "./owner-offers";
import { readPublicMenu, readPublicPromotions, safeMenuLink, type PublicMenu, type PublicPromotion } from "./public-offers";

export default function BusinessPublicOffers({ businessId, category, subCategory, legacyMenu, documentUrls }: {
    businessId: string; category: string; subCategory?: string; legacyMenu?: string; documentUrls: string[];
}) {
    const locale = useLocale();
    const t = offerLabels(locale);
    const legacy = safeMenuLink(legacyMenu);
    return <>
        {legacy && !documentUrls.some(url => safeMenuLink(url) === legacy) &&
            <a className="text-veci-text underline underline-offset-4" href={legacy} target="_blank" rel="noopener noreferrer">{t.legacyMenu}</a>}
        {eligibleForOffers({ category, subCategory }) && <PublicOffers key={businessId} businessId={businessId} locale={locale} />}
    </>;
}

function PublicOffers({ businessId, locale }: { businessId: string; locale: string }) {
    const t = offerLabels(locale);
    const [menu, setMenu] = useState<PublicMenu | null | "error">();
    const [promotions, setPromotions] = useState<PublicPromotion[] | "error">();
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        let refresh: ReturnType<typeof setTimeout>;
        readPublicMenu(businessId, controller.signal).then(
            value => { if (!controller.signal.aborted) setMenu(value); },
            () => { if (!controller.signal.aborted) setMenu("error"); },
        );
        async function loadPromotions() {
            try {
                const value = await readPublicPromotions(businessId, controller.signal);
                if (controller.signal.aborted) return;
                setPromotions(value);
                if (value.length) {
                    const next = Math.min(...value.map(item => Date.parse(item.availability.nextTransitionAt)));
                    refresh = setTimeout(() => {
                        setPromotions(undefined);
                        void loadPromotions();
                    }, Math.min(2147483647, Math.max(1000, next - Date.now())));
                }
            } catch {
                if (!controller.signal.aborted) setPromotions("error");
            }
        }
        void loadPromotions();
        return () => { clearTimeout(refresh); controller.abort(); };
    }, [businessId, attempt]);

    return <>
        {(menu === undefined || promotions === undefined) && <p role="status" className="text-veci-muted">{t.loading}</p>}
        {(menu === "error" || promotions === "error") && <p role="status" className="text-veci-muted">
            {t.error} <button type="button" className="underline" onClick={() => {
                if (menu === "error") setMenu(undefined);
                if (promotions === "error") setPromotions(undefined);
                setAttempt(value => value + 1);
            }}>{t.retry}</button>
        </p>}
        {menu && menu !== "error" && <MenuPresentation menu={menu} locale={locale} />}
        {promotions && promotions !== "error" && promotions.length > 0 &&
            <PromotionPresentation locale={locale} promotions={promotions.map(promotion => ({
                id: promotion.id, draft: promotion, availability: promotion.availability,
            }))} />}
    </>;
}
