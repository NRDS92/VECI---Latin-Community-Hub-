"use client";

import { businessOfferLimits } from "@ndrs92/contracts";
import { button, MenuFields, PromotionFields } from "./OwnerOfferFields";
import type { OfferLabels } from "./owner-offer-labels";
import type { PreparedOffers } from "./prepared-business-offers";

const panel = "min-w-0 space-y-3 rounded-xl border border-veci-divider bg-veci-surface p-4 text-veci-text";

export default function PreparedBusinessOfferFields({ offers, change, t, busy }: {
    offers: PreparedOffers; change: (offers: PreparedOffers) => void; t: OfferLabels; busy: boolean;
}) {
    const feedback = {
        saved: t.saved, pending: t.pendingDraft, disabled: t.disabled, invalid: t.invalid, error: t.error,
        uncertain: t.uncertainDraft, conflict: t.conflict,
    };
    const edit = (index: number, patch: Partial<PreparedOffers["promotions"][number]>) => change({
        ...offers, promotions: offers.promotions.map((item, row) => row === index ? { ...item, ...patch } : item),
    });
    const menu = offers.menu;
    return <div className="space-y-4">
        <p className="text-sm text-veci-muted">{t.preparedHint}</p>
        <section className={panel}>
            <h2 className="text-lg font-semibold">{t.publicMenu}</h2>
            {!menu ? (!offers.businessId && <button className={button} type="button" disabled={busy}
                onClick={() => change({ ...offers, menu: { draft: { sections: [], attachments: [] }, state: "pending" } })}>{t.menu}</button>)
                : <>
                    <p role="status">{menu.state === "conflict" ? t.draftConflict : feedback[menu.state]}</p>
                    <fieldset disabled={busy || menu.locked || menu.state === "saved"} className="space-y-3">
                        <MenuFields draft={menu.draft} t={t}
                            change={draft => change({ ...offers, menu: { draft, state: "pending" } })} />
                        {menu.state !== "saved" && <button className={button} type="button" onClick={() => {
                            if (window.confirm(t.unsaved)) change({ ...offers, menu: undefined });
                        }}>{t.remove}</button>}
                    </fieldset>
                </>}
        </section>
        <section className={panel}>
            <h2 className="text-lg font-semibold">{t.promotions}</h2>
            {offers.promotions.map((promotion, index) => <fieldset key={promotion.key} className={panel}
                disabled={busy || promotion.locked || promotion.state === "saved"}>
                <legend>{t.promotions} {index + 1}</legend>
                <p role="status">{feedback[promotion.state]}</p>
                <PromotionFields draft={promotion.draft} t={t} change={draft => edit(index, { draft, state: "pending" })} />
                {promotion.state !== "saved" && <button className={button} type="button" onClick={() => {
                    if (window.confirm(t.unsaved)) change({ ...offers, promotions: offers.promotions.filter(item => item.key !== promotion.key) });
                }}>{t.remove}</button>}
            </fieldset>)}
            {!offers.businessId && <button className={button} type="button" disabled={busy || offers.promotions.length >= businessOfferLimits.promotions}
                onClick={() => change({ ...offers, promotions: [...offers.promotions, {
                    key: crypto.randomUUID(), draft: { type: "happy_hour", title: "" }, state: "pending",
                }] })}>{t.create}</button>}
        </section>
    </div>;
}
