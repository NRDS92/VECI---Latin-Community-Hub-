
"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import CommunityDiscovery from "./CommunityDiscovery";

import DiscoveryTabs, { canKeepCategory } from "./DiscoveryTabs";
import AllDiscovery from "./all/AllDiscovery";
import EventsDiscovery from "../events/EventsDiscovery";
import BusinessDiscovery from "../business/BusinessDiscovery";
import FreelancerDiscovery from "../freelancer/FreelancerDiscovery";

import { CommunityDiscoverCategorySchema, CommunityDiscoverScopeKindSchema, normalizeCommunityDiscoverSearch } from "@ndrs92/contracts";
import type { DiscoverFilters } from "../../features/discover/discover.types";
import { communityDiscoverCities } from "@/features/discover/communityDiscoverCities";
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

    const [search, setSearch] = useState("");
    const [settledSearch, setSettledSearch] = useState("");
    useEffect(() => {
        const timeout = setTimeout(() => setSettledSearch(search), 300);
        return () => clearTimeout(timeout);
    }, [search]);
    const [scope, setScope] = useState("");
    const communityCategory = CommunityDiscoverCategorySchema.safeParse(category);
    const communityScope = CommunityDiscoverScopeKindSchema.safeParse(scope);
    const cityId = communityDiscoverCities.find(city => city.canonicalCityId === "geoapify:" + location?.placeId)?.canonicalCityId;
    const unsupportedCity = Boolean(location && !cityId);
    const communityFilters = {
        cityId,
        search: normalizeCommunityDiscoverSearch(settledSearch) || undefined,
        categoryId: activeType === "communities" && communityCategory.success ? communityCategory.data : undefined,
        scopeKind: communityScope.success ? communityScope.data : undefined,
    };
    const showCommunities = communityDiscoverEnabled && !communityUnsupported;
    function changeType(type: DiscoveryType) {
        if (!canKeepCategory(activeType, type, category)) setCategory("all");
        if (type !== "all" && type !== "communities") setScope("");
        if (type !== "all" && type !== "events") setDate("");
        setActiveType(type);
    }
    function clear() {
        setLocation(null);
        setDate("");
        setCategory("all");
        setSearch("");
        setSettledSearch("");
        setScope("");
    }
    const filters: DiscoverFilters = {
        search: settledSearch.trim() || undefined,
        city: location?.city || undefined,
        date: date || undefined,
        category: category === "all" ? undefined : category,
    };

    return (
        <section
            id="discovery"
            aria-label={t("discovery")}
            className="w-full min-w-0 mt-24"
            >
            <DiscoveryTabs
                activeType={activeType}
                communitiesLabel={showCommunities ? t("title") : undefined}
                onChange={changeType}
                search={search}
                onSearchChange={setSearch}
                scope={scope}
                onScopeChange={setScope}
                onClear={clear}
                location={location}
                onLocationChange={setLocation}
                date={date}
                onDateChange={setDate}
                category={category}
                onCategoryChange={setCategory}
            />
            <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                {activeType === "all" && <AllDiscovery filters={filters} />}
                {showCommunities && (activeType === "all" || activeType === "communities") && (
                    <CommunityDiscovery
                        filters={communityFilters}
                        unsupportedCity={unsupportedCity}
                        onClear={clear}
                        onUnsupported={activeType === "communities" ? hideCommunities : undefined}
                        onViewAll={activeType === "all" ? () => changeType("communities") : undefined}
                    />
                )}
                {activeType === "communities" && communityUnsupported && (
                    <p tabIndex={-1} ref={element => element?.focus()} role="alert" className="my-4 rounded-2xl border border-veci-divider/45 bg-veci-surface p-5">{t("unsupported")}</p>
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
