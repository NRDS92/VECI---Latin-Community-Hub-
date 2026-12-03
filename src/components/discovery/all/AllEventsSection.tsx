"use client";

import { Text } from "@/components/ui/primitives/Text";

import { useDiscover } from "../../../features/discover/useDiscover";
import EventBento from "../../../components/events/EventBento";

import type {
  DiscoverEvent,
  DiscoverFilters,
} from "../../../features/discover/discover.types";

interface AllEventsSectionProps {
  filters: DiscoverFilters;
}
export default function AllEventsSection({
  filters,
}: AllEventsSectionProps) {
    const {
        data,
        isLoading,
        error,
    } = useDiscover({
        ...filters,
        type: "events",
        page: 1,
        limit: 6,
    });
    if (isLoading) {
        return (
            <section>
                <div className="mb-6 flex items-center justify-between">
                    <Text as="h2" variant="heading">
                        Eventos cerca de ti
                    </Text>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map((item) => (
                        <div
                            key={item}
                            className="h-64 animate-pulse rounded-2xl bg-veci-subtle"
                        />
                    ))}
                </div>
            </section>
        );
    }

    if (error) {
        return (
            <section>
                <Text as="h2" variant="heading" className="mb-6">
                    Eventos cerca de ti
                </Text>

                <div className="rounded-2xl border border-veci-error/40 bg-veci-surface p-6 text-center text-sm text-veci-error">
                    No pudimos cargar los eventos.
                </div>
            </section>
        );
    }

    const events = (data?.recommended ?? []).filter(
        (item): item is DiscoverEvent => item.type === "event"
    );

    if (events.length === 0) {
        return (
            <section>
                <Text as="h2" variant="heading" className="mb-6">
                    Eventos cerca de ti
                </Text>

                <div className="rounded-2xl border border-veci-divider/45 bg-veci-surface p-10 text-center">
                    <p className="text-veci-muted">
                        No hay eventos disponibles en este momento.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section>
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <Text as="h2" variant="heading">
                        Eventos cerca de ti
                    </Text>

                    <p className="mt-1 text-sm text-veci-muted">
                        Descubre lo que está pasando en tu comunidad.
                    </p>
                </div>
            </div>

            <EventBento events={events} />
        </section>
    );
}