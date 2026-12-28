"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { EventOrganizerAnalyticsAudienceResponseSchema, EventOrganizerAnalyticsResponseSchema, type EventOrganizerAnalytics, type EventOrganizerAudience as Audience } from "@ndrs92/contracts";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { Button } from "@/components/ui/primitives/Button";
import { Link } from "@/i18n/navigation";
import api from "@/lib/api";

type Distribution = Audience["viewers"]["nationality"] | Audience["viewers"]["residenceCity"];

function AudienceDistribution({ title, data }: { title: string; data: Distribution }) {
    const t = useTranslations("EventAnalytics");
    const format = useFormatter();
    return (
        <div className="space-y-2">
            <h3 className="font-medium">{title}</h3>
            {data.status === "available" ? (
                <>
                    <p className="text-sm text-veci-muted">{t("demographicsCoverage." + data.coverage)}</p>
                    <ul className="space-y-1">
                        {data.groups.map((group) => (
                            <li key={group.key} className="flex flex-wrap justify-between gap-2">
                                <span>{group.label}</span>
                                <span>{format.number(group.count)} · {format.number(group.fraction, { style: "percent", maximumFractionDigits: 1 })}</span>
                            </li>
                        ))}
                    </ul>
                </>
            ) : <p>{t("demographicsState." + data.status)}</p>}
        </div>
    );
}

function Analytics() {
    const { id } = useParams<{ id: string }>();
    const t = useTranslations("EventAnalytics");
    const format = useFormatter();
    const [cohort, setCohort] = useState<keyof Audience>("viewers");
    const [attempt, setAttempt] = useState(0);
    const [result, setResult] = useState<{ id: string; attempt: number; data?: EventOrganizerAnalytics; audience?: Audience }>();
    const current = result?.id === id && result.attempt === attempt ? result : undefined;
    const data = current?.data;

    useEffect(() => {
        const controller = new AbortController();
        const url = "/events/" + encodeURIComponent(id) + "/analytics";
        api.get<unknown>(url, { signal: controller.signal }).then(({ data: payload }) => {
            if (!controller.signal.aborted) {
                const enriched = EventOrganizerAnalyticsAudienceResponseSchema.safeParse(payload);
                if (enriched.success) {
                    const { audience, ...data } = enriched.data.data;
                    setResult({ id, attempt, data, audience });
                } else {
                    setResult({ id, attempt, data: EventOrganizerAnalyticsResponseSchema.parse(payload).data });
                }
            }
        }).catch(() => {
            if (!controller.signal.aborted) setResult({ id, attempt });
        });
        return () => controller.abort();
    }, [id, attempt]);

    const cards = data && [
        { label: t("views"), value: format.number(data.totalViews) },
        { label: t("viewers"), value: format.number(data.uniqueAuthenticatedViewers) },
        { label: t("attendees"), value: format.number(data.currentConfirmedAttendees) },
        { label: t("conversion"), value: data.authenticatedAttendanceConversionRate === null ? t("noCohort")
            : format.number(data.authenticatedAttendanceConversionRate, { style: "percent", maximumFractionDigits: 1 }) },
    ];
    const formatDay = (day: string) => format.dateTime(new Date(day + "T00:00:00Z"), { dateStyle: "medium", timeZone: "UTC" });
    return (
        <main className="mx-auto min-h-screen max-w-6xl space-y-6 px-5 pb-16 pt-28 text-veci-text">
            <Link href="/user/myEvents" className="text-veci-action underline">{t("back")}</Link>
            <header className="space-y-2">
                <h1 className="text-3xl font-semibold">{t("title")}</h1>
                {data && <><p className="break-words text-xl">{data.event.title}</p>
                    <p className="text-veci-muted">{t("publication." + (data.event.publicationStatus ?? "unknown"))}</p></>}
            </header>
            {!current && <p role="status">{t("loading")}</p>}
            {current && !data && (
                <div className="space-y-3"><p role="alert">{t("failed")}</p>
                    <Button variant="secondary" onClick={() => setAttempt((value) => value + 1)}>{t("retry")}</Button></div>
            )}
            {data && cards && (
                <>
                    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {cards.map(({ label, value }) => (
                            <div key={label} className="rounded-xl border border-veci-divider bg-veci-surface p-4">
                                <dt className="text-sm text-veci-muted">{label}</dt>
                                <dd className="mt-1 text-2xl font-semibold">{value}</dd>
                            </div>
                        ))}
                    </dl>
                    <section className="space-y-3 rounded-xl border border-veci-divider bg-veci-surface p-4">
                        <h2 className="text-lg font-semibold">{t("timeline")}</h2>
                        <p className="text-sm text-veci-muted">{t("coverage")}</p>
                        {data.timeline.recordedDays.length ? (
                            <div className="overflow-x-auto">
                                <table className="w-full text-start text-sm">
                                    <caption className="sr-only">{t("timeline")}</caption>
                                    <thead><tr className="text-start">
                                        <th scope="col" className="p-2 text-start">{t("day")}</th>
                                        <th scope="col" className="p-2 text-start">{t("anonymous")}</th>
                                        <th scope="col" className="p-2 text-start">{t("signedInViews")}</th>
                                        <th scope="col" className="p-2 text-start">{t("confirmed")}</th>
                                        <th scope="col" className="p-2 text-start">{t("cancelled")}</th>
                                    </tr></thead>
                                    <tbody>{data.timeline.recordedDays.map((row) => (
                                        <tr key={row.day} className="border-t border-veci-divider">
                                            <th scope="row" className="p-2 text-start font-medium">{formatDay(row.day)}</th>
                                            <td className="p-2">{format.number(row.anonymousViews)}</td>
                                            <td className="p-2">{format.number(row.authenticatedViews)}</td>
                                            <td className="p-2">{format.number(row.confirmations)}</td>
                                            <td className="p-2">{format.number(row.cancellations)}</td>
                                        </tr>
                                    ))}</tbody>
                                </table>
                            </div>
                        ) : <p>{t("empty")}</p>}
                    </section>
                    <section className="space-y-2 rounded-xl border border-veci-divider bg-veci-surface p-4">
                        <h2 className="text-lg font-semibold">{t("audience")}</h2>
                        {current?.audience ? (
                            <>
                                <div role="group" aria-label={t("audience")} className="flex flex-wrap gap-2">
                                    <Button variant="secondary" aria-pressed={cohort === "viewers"} onClick={() => setCohort("viewers")}>{t("audienceViewers")}</Button>
                                    <Button variant="secondary" aria-pressed={cohort === "attendees"} onClick={() => setCohort("attendees")}>{t("audienceAttendees")}</Button>
                                </div>
                                <div className="grid gap-4 md:grid-cols-2">
                                    <AudienceDistribution title={t("nationality")} data={current.audience[cohort].nationality} />
                                    <AudienceDistribution title={t("residenceCity")} data={current.audience[cohort].residenceCity} />
                                </div>
                            </>
                        ) : <p>{t("demographicsUnavailable")}</p>}
                    </section>
                </>
            )}
        </main>
    );
}

export default function EventAnalyticsPage() {
    return <ProtectedRoute><Analytics /></ProtectedRoute>;
}
