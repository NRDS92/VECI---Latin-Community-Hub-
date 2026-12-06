"use client";

import AllEventsSection from "./AllEventsSection";
import AllBusinessSection from "./AllBusinessSection";
import AllFreelancerSection from "./AllFreelancerSection";
import type { DiscoverFilters } from "../../../features/discover/discover.types";

interface AllDiscoveryProps {
filters: DiscoverFilters;
}

export default function AllDiscovery({ filters }: AllDiscoveryProps) {
const { date, ...undated } = filters;
return (
    <section className="space-y-16 pb-20">
        <AllEventsSection filters={{ ...undated, date }} />
        <AllBusinessSection filters={undated} />
        <AllFreelancerSection filters={undated} />
    </section>
);
}
