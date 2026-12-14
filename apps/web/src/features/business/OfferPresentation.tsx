import { promotionWeekdays, type BusinessMenuDraft, type BusinessPromotionDraft } from "@ndrs92/contracts";
import { offerLabels } from "./owner-offer-labels";
import { safeMenuLink, type PublicMenu, type PublicPromotion } from "./public-offers";

const surface = "min-w-0 space-y-4 rounded-2xl border border-veci-divider bg-veci-surface p-4 text-veci-text sm:p-6";

export function MenuPresentation({ menu, locale }: { menu: BusinessMenuDraft | PublicMenu; locale: string }) {
    const t = offerLabels(locale);
    const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
    return <section className={surface}>
        <h2 className="text-xl font-semibold">{t.publicMenu}</h2>
        {menu.sections.map(section => <section key={section.id} className="space-y-2">
            <h3 className="break-words font-semibold">{section.name || t.untitled}</h3>
            <ul className="divide-y divide-veci-divider">
                {section.items.map(item => <li key={item.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <div className="min-w-0 break-words">
                        <p className="font-medium">{item.name || t.untitled}</p>
                        {item.description && <p className="whitespace-pre-line text-sm text-veci-muted">{item.description}</p>}
                        <p className="text-sm text-veci-muted">{item.availability === "available" ? t.available : t.unavailableItem}</p>
                    </div>
                    {item.price && <span className="shrink-0 tabular-nums">{currency.format(item.price.minorUnits / 100)}</span>}
                </li>)}
            </ul>
        </section>)}
        {menu.attachments.length > 0 && <ul className="space-y-2">
            {menu.attachments.map(attachment => {
                if (!("url" in attachment)) return null;
                const url = safeMenuLink(attachment.url);
                return url && <li key={attachment.id}><a href={url} target="_blank" rel="noopener noreferrer"
                    className="break-all underline underline-offset-4">{attachment.title} <span className="text-sm text-veci-muted">({new URL(url).hostname})</span></a></li>;
            })}
        </ul>}
    </section>;
}

type PromotionItem = { id: string; draft: BusinessPromotionDraft; state?: string; availability?: PublicPromotion["availability"] };

export function PromotionPresentation({ promotions, locale }: { promotions: PromotionItem[]; locale: string }) {
    const t = offerLabels(locale);
    const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
    const dates = (day: string) => date.format(new Date(day + "T00:00:00Z"));
    return <section className={surface}>
        <h2 className="text-xl font-semibold">{t.promotions}</h2>
        <div className="divide-y divide-veci-divider">
            {promotions.map(({ id, draft, availability, state }) => {
                const schedule = draft.schedule;
                const dateTime = availability && schedule && "timeZone" in schedule && typeof schedule.timeZone === "string"
                    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: schedule.timeZone })
                    : undefined;
                return <article key={id} className="space-y-2 break-words py-3">
                    <header className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-semibold">{draft.title || t.untitled}</h3>
                        {(availability || state) && <span className="rounded-full border border-veci-border px-2 py-1 text-xs">
                            {availability ? (availability.state === "active" ? t.activeNow : t.upcoming) : state}
                        </span>}
                    </header>
                    {draft.description && <p className="whitespace-pre-line">{draft.description}</p>}
                    {schedule && <div className="space-y-1 text-sm text-veci-muted">
                        <p>{promotionWeekdays.flatMap((day, index) => schedule.weekdays.includes(day) ? [t.days[index]] : []).join(", ")} · {schedule.startLocal}–{schedule.endLocal}</p>
                        {schedule.endLocal < schedule.startLocal && <p>{t.overnight}</p>}
                        {schedule.validFrom && <p>{t.from} <time dateTime={schedule.validFrom}>{dates(schedule.validFrom)}</time></p>}
                        {schedule.validThrough && <p>{t.through} <time dateTime={schedule.validThrough}>{dates(schedule.validThrough)}</time></p>}
                        {dateTime && availability && <p>
                            <time dateTime={availability.startsAt}>{dateTime.format(new Date(availability.startsAt))}</time>
                            {" – "}
                            <time dateTime={availability.endsAt}>{dateTime.format(new Date(availability.endsAt))}</time>
                        </p>}
                    </div>}
                    {draft.terms && <div><h4 className="font-medium">{t.terms}</h4><p className="whitespace-pre-line text-sm text-veci-muted">{draft.terms}</p></div>}
                </article>;
            })}
        </div>
    </section>;
}
