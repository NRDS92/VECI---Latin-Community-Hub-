"use client";

import { useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/primitives/Button";
import { Link } from "@/i18n/navigation";
import { eventsService } from "@/features/events/events.service";
import type { ManagedEvent } from "@/features/events/events.types";
import { useMyEvents } from "@/features/account/favorites/useMyEvents";

export default function MyEvents() {
    const t = useTranslations("EventManagement");
    const analytics = useTranslations("EventAnalytics");
    const format = useFormatter();
    const { events, loading, error, legacy, refetch } = useMyEvents();
    const dialog = useRef<HTMLDialogElement>(null);
    const inFlight = useRef(false);
    const [target, setTarget] = useState<ManagedEvent>();
    const [deleting, setDeleting] = useState(false);
    const [deleteFailed, setDeleteFailed] = useState(false);

    async function confirmDeletion() {
        if (!target || inFlight.current) return;
        inFlight.current = true;
        setDeleting(true);
        setDeleteFailed(false);
        try {
            await eventsService.deleteEvent(target._id);
            dialog.current?.close();
            setTarget(undefined);
            refetch();
        } catch {
            setDeleteFailed(true);
        } finally {
            inFlight.current = false;
            setDeleting(false);
        }
    }

    return (
        <main className="mx-auto min-h-screen max-w-6xl space-y-6 px-5 pb-16 pt-28 text-veci-text">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-3xl font-semibold">{t("myEvents")}</h1>
                <Link href="/create/event" className="font-semibold text-veci-action underline">{t("create")}</Link>
            </header>
            {loading ? <p role="status">{t("loadingEvents")}</p> : error ? (
                <div className="space-y-2"><p role="alert">{t("eventsError")}</p><Button variant="secondary" onClick={refetch}>{t("retry")}</Button></div>
            ) : (
                <>
                    {legacy && <p className="text-sm text-veci-muted">{t("legacyList")}</p>}
                    {!events.length && <p>{t("noEvents")}</p>}
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {events.map(event => {
                            const date = new Date(event.dateStart);
                            const publicSlug = event.publicSlug;
                            const status = event.status === "blocked" ? "blocked"
                                : event.moderation?.status === "PENDING" ? "pending"
                                    : event.moderation?.status === "REJECTED" ? "rejected"
                                        : event.publicationStatus === "PUBLISHED" ? "published"
                                            : event.publicationStatus === "ARCHIVED" ? "archived"
                                                : legacy && event.moderation?.status === "APPROVED" ? "approved" : "unpublished";
                            return (
                                <li key={event._id} className="min-w-0 overflow-hidden rounded-2xl border border-veci-divider bg-veci-surface">
                                    {event.images?.[0] && <img src={event.images[0]} alt="" className="aspect-video w-full object-cover" />}
                                    <article className="space-y-2 p-4">
                                        <h2 className="break-words text-lg font-semibold">{event.title}</h2>
                                        <p className="text-sm text-veci-muted">{event.organizer?.name ?? t(event.organizer?.type ?? (event.businessId ? "business" : "legacyOrganizer"))}</p>
                                        <p className="text-sm text-veci-muted">{Number.isNaN(date.getTime()) ? t("dateRequired") : format.dateTime(date, { dateStyle: "medium", timeStyle: "short" })}</p>
                                        <p className="text-sm">{t("status." + status)}</p>
                                        <div className="flex flex-wrap items-center gap-3">
                                            {publicSlug || (legacy && status === "approved" && event.slug) ? <Link className="text-veci-action underline" prefetch={false} href={"/events/" + encodeURIComponent(publicSlug ?? event.slug!)}>{t("view")}</Link> : null}
                                            <Link className="text-veci-action underline" prefetch={false} href={"/events/analytics/" + encodeURIComponent(event._id)}>{analytics("title")}</Link>
                                            <Link className="text-veci-action underline" prefetch={false} href={"/events/edit/" + encodeURIComponent(event._id)}>{t("edit")}</Link>
                                            <Button size="sm" variant="ghost" onClick={() => { setTarget(event); setDeleteFailed(false); dialog.current?.showModal(); }}>{t("delete")}</Button>
                                        </div>
                                        {!(publicSlug || (legacy && status === "approved" && event.slug)) && <details className="text-sm"><summary className="cursor-pointer text-veci-action">{t("view")}</summary><p className="mt-2 break-words">{event.address}</p>{event.description && <p className="mt-1 whitespace-pre-line break-words">{event.description}</p>}</details>}
                                    </article>
                                </li>
                            );
                        })}
                    </ul>
                </>
            )}
            <dialog ref={dialog} onCancel={event => { if (deleting) event.preventDefault(); }} aria-labelledby="event-delete-title"
                className="m-auto w-[min(90vw,32rem)] space-y-4 rounded-xl border border-veci-divider bg-veci-surface p-6 text-veci-text backdrop:bg-black/50">
                <h2 id="event-delete-title" className="text-lg font-semibold">{t("confirmDelete")}</h2>
                {target && <p>{t("deleteDescription", { title: target.title })}</p>}
                {deleteFailed && <p role="alert">{t("deleteFailed")}</p>}
                <div className="flex flex-wrap justify-end gap-3">
                    <Button variant="secondary" disabled={deleting} onClick={() => dialog.current?.close()}>{t("cancel")}</Button>
                    <Button disabled={deleting} onClick={confirmDeletion}>{t(deleting ? "deleting" : "delete")}</Button>
                </div>
            </dialog>
        </main>
    );
}
