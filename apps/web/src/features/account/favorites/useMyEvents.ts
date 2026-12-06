"use client";

import { useEffect, useState } from "react";
import { eventsService } from "@/features/events/events.service";
import type { ManagedEvent } from "@/features/events/events.types";

export function useMyEvents() {
    const [events, setEvents] = useState<ManagedEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [legacy, setLegacy] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        eventsService.getManageableEvents(controller.signal).then(result => {
            if (controller.signal.aborted) return;
            setEvents(result.events);
            setLegacy(result.legacy);
            setError(false);
        }).catch(() => {
            if (!controller.signal.aborted) setError(true);
        }).finally(() => {
            if (!controller.signal.aborted) setLoading(false);
        });
        return () => controller.abort();
    }, [attempt]);

    return { events, loading, error, legacy, refetch() { setLoading(true); setAttempt(value => value + 1); } };
}
