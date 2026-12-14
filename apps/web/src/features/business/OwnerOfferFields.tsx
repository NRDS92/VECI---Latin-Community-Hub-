"use client";

import { businessOfferLimits, promotionWeekdays, type BusinessMenuDraft, type BusinessPromotionDraft } from "@ndrs92/contracts";
import { useState } from "react";
import { moveItem, parseEuro } from "./owner-offers";
import type { OfferLabels } from "./owner-offer-labels";

export const field = "w-full rounded-xl border border-current/20 bg-transparent px-3 py-2";
export const button = "rounded-xl border border-current/20 px-3 py-2 text-sm font-semibold hover:bg-current/5 disabled:opacity-50";
const panel = "min-w-0 space-y-3 rounded-xl border border-current/20 p-3";

function Controls({ index, total, move, remove, t }: {
    index: number; total: number; move: (delta: number) => void; remove: () => void; t: OfferLabels;
}) {
    return <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={index === 0} onClick={() => move(-1)}>{t.up}</button>
        <button type="button" className={button} disabled={index === total - 1} onClick={() => move(1)}>{t.down}</button>
        <button type="button" className={button} onClick={remove}>{t.remove}</button>
    </div>;
}

function Price({ value, label, onChange }: { value?: number; label: string; onChange: (value?: number) => void }) {
    const [text, setText] = useState(value === undefined ? "" : (value / 100).toFixed(2));
    return <label>{label}<input className={field} inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?"
        value={text} onChange={event => {
            const next = event.target.value;
            setText(next);
            onChange(next === "" ? undefined : parseEuro(next) ?? -1);
        }} /></label>;
}

export function MenuFields({ draft, change, t }: { draft: BusinessMenuDraft; change: (draft: BusinessMenuDraft) => void; t: OfferLabels }) {
    const sections = (sections: BusinessMenuDraft["sections"]) => change({ ...draft, sections });
    return <>
        {draft.sections.map((section, index) => {
            const update = (next: typeof section) => sections(draft.sections.map(item => item.id === section.id ? next : item));
            return <fieldset key={section.id} className={panel}>
                <legend>{t.section} {index + 1}</legend>
                <label>{t.name}<input className={field} maxLength={100} value={section.name}
                    onChange={e => update({ ...section, name: e.target.value })} /></label>
                <Controls index={index} total={draft.sections.length} t={t}
                    move={delta => sections(moveItem(draft.sections, index, delta))}
                    remove={() => sections(draft.sections.filter(item => item.id !== section.id))} />
                {section.items.map((item, itemIndex) => {
                    const set = (next: typeof item) => update({ ...section, items: section.items.map(row => row.id === item.id ? next : row) });
                    return <fieldset key={item.id} className={panel}>
                        <legend>{t.item} {itemIndex + 1}</legend>
                        <label>{t.name}<input className={field} maxLength={100} value={item.name} onChange={e => set({ ...item, name: e.target.value })} /></label>
                        <label>{t.description}<textarea className={field} maxLength={500} value={item.description ?? ""} onChange={e => set({ ...item, description: e.target.value })} /></label>
                        <Price value={item.price?.minorUnits} label={t.price}
                            onChange={value => set({ ...item, price: value === undefined ? undefined : { minorUnits: value, currency: "EUR" } })} />
                        <label className="flex gap-2"><input type="checkbox" checked={item.availability === "available"}
                            onChange={e => set({ ...item, availability: e.target.checked ? "available" : "unavailable" })} />{t.available}</label>
                        <Controls index={itemIndex} total={section.items.length} t={t}
                            move={delta => update({ ...section, items: moveItem(section.items, itemIndex, delta) })}
                            remove={() => update({ ...section, items: section.items.filter(row => row.id !== item.id) })} />
                    </fieldset>;
                })}
                <button type="button" className={button} disabled={draft.sections.reduce((sum, row) => sum + row.items.length, 0) >= businessOfferLimits.items}
                    onClick={() => update({ ...section, items: [...section.items, { id: crypto.randomUUID(), name: "", availability: "available" }] })}>{t.addItem}</button>
            </fieldset>;
        })}
        <button type="button" className={button} disabled={draft.sections.length >= businessOfferLimits.sections}
            onClick={() => sections([...draft.sections, { id: crypto.randomUUID(), name: "", items: [] }])}>{t.addSection}</button>
        {draft.attachments.map(({ id, ...attachment }) => attachment.kind === "external" && <fieldset key={id} className={panel}>
            <legend>{t.link}</legend>
            <label>{t.name}<input className={field} maxLength={100} value={attachment.title} onChange={event => change({
                ...draft, attachments: draft.attachments.map(row => row.id === id ? { ...row, title: event.target.value } : row),
            })} /></label>
            <label>HTTPS<input className={field} type="url" maxLength={2048} value={attachment.url} onChange={event => change({
                ...draft, attachments: draft.attachments.map(row => row.id === id ? { ...attachment, id, url: event.target.value } : row),
            })} /></label>
            <button type="button" className={button} onClick={() => change({ ...draft, attachments: draft.attachments.filter(row => row.id !== id) })}>{t.remove}</button>
        </fieldset>)}
        <button type="button" className={button} disabled={draft.attachments.length >= businessOfferLimits.attachments}
            onClick={() => change({ ...draft, attachments: [...draft.attachments, { id: crypto.randomUUID(), kind: "external", title: "", url: "" }] })}>{t.addLink}</button>
    </>;
}

export function PromotionFields({ draft, change, t }: { draft: BusinessPromotionDraft; change: (draft: BusinessPromotionDraft) => void; t: OfferLabels }) {
    const schedule = draft.schedule;
    return <>
        <label>{t.name}<input className={field} maxLength={100} value={draft.title} onChange={e => change({ ...draft, title: e.target.value })} /></label>
        <label>{t.description}<textarea className={field} maxLength={500} value={draft.description ?? ""} onChange={e => change({ ...draft, description: e.target.value })} /></label>
        <label>{t.terms}<textarea className={field} maxLength={1000} value={draft.terms ?? ""} onChange={e => change({ ...draft, terms: e.target.value })} /></label>
        <label className="flex gap-2"><input type="checkbox" checked={!!schedule} onChange={e => change({ ...draft,
            schedule: e.target.checked ? { weekdays: [], startLocal: "", endLocal: "" } : undefined,
        })} />{t.schedule}</label>
        {schedule && <fieldset className={panel}>
            <legend>{t.schedule}</legend>
            <p>{t.zone}</p>
            <div className="flex flex-wrap gap-3">
                {promotionWeekdays.map((day, index) => <label key={day} className="flex gap-1">
                    <input type="checkbox" checked={schedule.weekdays.includes(day)} onChange={event => change({ ...draft, schedule: {
                        ...schedule, weekdays: event.target.checked ? [...schedule.weekdays, day] : schedule.weekdays.filter(item => item !== day),
                    } })} />{t.days[index]}
                </label>)}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <label>{t.start}<input className={field} type="time" value={schedule.startLocal} onChange={e => change({ ...draft, schedule: { ...schedule, startLocal: e.target.value } })} /></label>
                <label>{t.end}<input className={field} type="time" value={schedule.endLocal} onChange={e => change({ ...draft, schedule: { ...schedule, endLocal: e.target.value } })} /></label>
                <label>{t.from}<input className={field} type="date" value={schedule.validFrom ?? ""} onChange={e => change({ ...draft, schedule: { ...schedule, validFrom: e.target.value || undefined } })} /></label>
                <label>{t.through}<input className={field} type="date" value={schedule.validThrough ?? ""} onChange={e => change({ ...draft, schedule: { ...schedule, validThrough: e.target.value || undefined } })} /></label>
            </div>
            {schedule.endLocal && schedule.startLocal > schedule.endLocal && <p>{t.overnight}</p>}
        </fieldset>}
    </>;
}
