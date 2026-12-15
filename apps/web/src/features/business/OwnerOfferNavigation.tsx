"use client";

import { useEffect, useState } from "react";
import type { OwnerBusiness } from "@ndrs92/contracts";
import { Link } from "@/i18n/navigation";
import { getPublicBusinessContentBySlug, getPublicBusinesses } from "@/lib/api/public-content";
import type { OfferLabels } from "./owner-offer-labels";

export default function OwnerOfferNavigation({ business, t, preview = false, editing = false }: {
    business: OwnerBusiness; t: OfferLabels; preview?: boolean; editing?: boolean;
}) {
    const [slug, setSlug] = useState<string | null>();
    const { _id: id, slug: storedSlug, location: { cityId } } = business;
    useEffect(() => {
        let active = true;
        async function load() {
            const direct = await getPublicBusinessContentBySlug(storedSlug);
            if (!active) return;
            if (direct?.entity.id === id) { setSlug(direct.publication.slug); return; }
            const list = await getPublicBusinesses({ cityId, limit: 50 });
            const match = list.find(item => item.id === id);
            if (active) setSlug(match?.slug ?? null);
        }
        load().catch(() => { if (active) setSlug(null); });
        return () => { active = false; };
    }, [id, storedSlug, cityId]);

    const offers = "/user/myBusiness/" + id + "/offers/";
    return <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-veci-text [&_a]:underline">
        {!editing && <Link href={"/business/edit/" + id}>{t.editBusiness}</Link>}
        {preview ? <><Link href={offers + "menu"}>{t.menu}</Link><Link href={offers + "happy-hours"}>{t.promotions}</Link></>
            : <Link href={offers + "preview"}>{t.preview}</Link>}
        {slug ? <Link href={"/business/" + encodeURIComponent(slug)}>{t.profile}</Link>
            : slug === null && <span className="text-veci-muted">{t.profileUnavailable}</span>}
    </nav>;
}
