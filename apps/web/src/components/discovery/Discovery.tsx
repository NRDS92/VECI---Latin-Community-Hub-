
"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import CommunityDiscovery from "./CommunityDiscovery";

import DiscoveryTabs from "./DiscoveryTabs";
import AllDiscovery from "./all/AllDiscovery";
import EventsDiscovery from "../events/EventsDiscovery";
import BusinessDiscovery from "../business/BusinessDiscovery";
import FreelancerDiscovery from "../freelancer/FreelancerDiscovery";

import type { DiscoverFilters } from "../../features/discover/discover.types";
import type { LocationData } from "@/features/location/location.types";

export type DiscoveryType = "all" | "events" | "business" | "freelancers" | "communities";

const communityDiscoverEnabled = process.env.NEXT_PUBLIC_COMMUNITY_DISCOVER_ENABLED !== "false";

export default function Discovery() {
    const t = useTranslations("CommunityDiscover");
    const [communityUnsupported, setCommunityUnsupported] = useState(false);
    const hideCommunities = useCallback(() => setCommunityUnsupported(true), []);
    const [activeType, setActiveType] =
        useState<DiscoveryType>("all");

    const [location, setLocation] =
        useState<LocationData | null>(null);

    const [date, setDate] = useState("");
    const [category, setCategory] = useState("all");

    const filters: DiscoverFilters = {
        city: location?.city || undefined,
        date: date || undefined,
        category: category === "all" ? undefined : category,
    };

    return (
        <section
            id="discovery"
            aria-label="Descubrir eventos y negocios"
            className="w-full min-w-0 mt-24"
            >
            <DiscoveryTabs
                activeType={activeType}
                communitiesLabel={communityDiscoverEnabled && !communityUnsupported ? t("title") : undefined}
                onChange={setActiveType}
                location={location}
                onLocationChange={setLocation}
                date={date}
                onDateChange={setDate}
                category={category}
                onCategoryChange={setCategory}
            />
            <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                {communityDiscoverEnabled && activeType === "communities" && (communityUnsupported
                    ? <p tabIndex={-1} ref={element => element?.focus()} role="alert" className="my-4 rounded-2xl border border-veci-divider/45 bg-veci-surface p-5">{t("unsupported")}</p>
                    : <CommunityDiscovery onUnsupported={hideCommunities} />)}
                {activeType === "all" && (
                    <AllDiscovery filters={filters} />
                )}
                {activeType === "events" && (
                    <EventsDiscovery filters={filters} />
                )}
                {activeType === "business" && (
                    <BusinessDiscovery filters={filters} />
                )}
                {activeType === "freelancers" && (
                    <FreelancerDiscovery filters={filters} />
                )}
            </div>
        </section>
    );
}
