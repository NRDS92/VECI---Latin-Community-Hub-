"use client";

import { Text } from "@/components/ui/primitives/Text";

import type { DiscoverFilters, DiscoverFreelancer } from "@/features/discover/discover.types";
import { useDiscover } from "@/features/discover/useDiscover";
import FreelancerCard from "@/components/freelancer/FreelancerCard";

export default function AllFreelancerSection({ filters }: { filters: DiscoverFilters }) {
  const { data, isLoading, error } = useDiscover({ ...filters, type: "freelancers", limit: 3 });
  const profiles = (data?.recommended ?? []).filter((item): item is DiscoverFreelancer => item.type === "freelancer");
  if (isLoading || error || profiles.length === 0) return null;
  return <section><Text as="h2" variant="heading" className="mb-5">Profesionales de tu comunidad</Text><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{profiles.map((profile) => <FreelancerCard key={profile.id} freelancer={profile} />)}</div></section>;
}
