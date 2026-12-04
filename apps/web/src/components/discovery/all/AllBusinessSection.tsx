"use client";

import { Text } from "@/components/ui/primitives/Text";

import { useDiscover } from "../../../features/discover/useDiscover";
import BusinessBento from "../../../components/business/BusinessBento";
import type {
  DiscoverBusiness,
  DiscoverFilters,
} from "../../../features/discover/discover.types";

interface AllBusinessSectionProps {
  filters: DiscoverFilters;
}
export default function AllBusinessSection({
  filters,
}: AllBusinessSectionProps) {
    const {
        data,
        isLoading,
        error,
    } = useDiscover({
        ...filters,
        type: "business",
        page: 1,
        limit: 6,
    });

    if (isLoading) {
        return (
            <section>
                <div className="mb-6">
                    <Text as="h2" variant="heading">
                        Negocios de tu comunidad
                    </Text>

                    <p className="mt-1 text-sm text-veci-muted">
                        Descubre negocios y servicios de la comunidad latina.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
                    Negocios de tu comunidad
                </Text>

                <div className="rounded-2xl border border-veci-error/40 bg-veci-surface p-6 text-center text-sm text-veci-error">
                    No pudimos cargar los negocios.
                </div>
            </section>
        );
    }

    const businesses = (data?.recommended ?? []).filter(
        (item): item is DiscoverBusiness =>
            item.type === "business"
    );

    if (!businesses.length) {
        return (
            <section>
                <Text as="h2" variant="heading" className="mb-6">
                    Negocios de tu comunidad
                </Text>

                <div className="rounded-2xl border border-veci-divider/45 bg-veci-surface p-10 text-center">
                    <p className="text-veci-muted">
                        No hay negocios disponibles en este momento.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section>
            <div className="mb-6">
                <Text as="h2" variant="heading">
                    Negocios de tu comunidad
                </Text>

                <p className="mt-1 text-sm text-veci-muted">
                    Descubre negocios y servicios de la comunidad latina.
                </p>
            </div>

            <BusinessBento businesses={businesses} />
        </section>
    );
}