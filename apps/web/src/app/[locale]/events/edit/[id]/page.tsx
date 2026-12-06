"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import EventForm from "@/components/create/EventForm";
import { Button } from "@/components/ui/primitives/Button";
import { useMyEvents } from "@/features/account/favorites/useMyEvents";
import { Link } from "@/i18n/navigation";

export default function EditEventPage() {
    const { id } = useParams<{ id: string }>();
    return <ProtectedRoute><EditEvent id={id} /></ProtectedRoute>;
}

function EditEvent({ id }: { id: string }) {
    const t = useTranslations("EventManagement");
    const { events, loading, error, refetch } = useMyEvents();
    const event = events.find(item => item._id === id);
    return (
        <main className="mx-auto min-h-screen max-w-4xl space-y-6 px-5 pb-16 pt-28 text-veci-text">
            <Link href="/user/myEvents" className="text-veci-action underline">{t("myEvents")}</Link>
            <h1 className="text-3xl font-semibold">{t("edit")}</h1>
            {loading ? <p role="status">{t("loadingEvents")}</p> : error ? (
                <div className="space-y-2"><p role="alert">{t("eventsError")}</p><Button variant="secondary" onClick={refetch}>{t("retry")}</Button></div>
            ) : event ? <EventForm key={id} initial={event} /> : <p role="alert">{t("notManageable")}</p>}
        </main>
    );
}
