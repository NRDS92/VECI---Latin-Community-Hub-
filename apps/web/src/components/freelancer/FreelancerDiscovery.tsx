"use client";

import { useDiscover } from "@/features/discover/useDiscover";
import type { DiscoverFilters, DiscoverFreelancer } from "@/features/discover/discover.types";
import FreelancerCard from "./FreelancerCard";

export default function FreelancerDiscovery({ filters }: { filters: DiscoverFilters }) {
  const { data, isLoading, error } = useDiscover({ ...filters, type: "freelancers", page: 1, limit: 12 });
  const profiles = (data?.recommended ?? []).filter((item): item is DiscoverFreelancer => item.type === "freelancer");
  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
      <h1 className="mb-2 text-2xl font-bold text-veci-text">Profesionales independientes</h1>
      <p className="mb-6 text-sm text-veci-muted">Encuentra servicios y profesionales de tu comunidad.</p>
      {isLoading ? <p role="status">Cargando perfiles…</p> : error ? <p role="alert">No se pudieron cargar los perfiles.</p> : profiles.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{profiles.map((profile) => <FreelancerCard key={profile.id} freelancer={profile} />)}</div> : <p className="rounded-xl border bg-veci-surface p-8 text-veci-muted">Todavía no hay perfiles públicos disponibles.</p>}
    </section>
  );
}
