
"use client";

import controlStyles from "@/components/ui/primitives/primitives.module.css";
import { Button } from "@/components/ui/primitives/Button";
import { IconButton } from "@/components/ui/primitives/IconButton";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CommunityDiscoverCategorySchema, CommunityDiscoverScopeKindSchema } from "@ndrs92/contracts";
import {
  CalendarDays,
  ChevronDown,
  MapPin,
  SlidersHorizontal,
  X,
} from "lucide-react";

import type { DiscoveryType } from "./Discovery";
import type { LocationData } from "@/features/location/location.types";
import { communityDiscoverCities } from "@/features/discover/communityDiscoverCities";
import LocationSelector from "@/components/location/LocationSelector";

interface DiscoveryTabsProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  scope?: string;
  onScopeChange?: (value: string) => void;
  onClear?: () => void;
  activeType: DiscoveryType;
  communitiesLabel?: string;
  onChange: (type: DiscoveryType) => void;
  location: LocationData | null;
  onLocationChange: (location: LocationData | null) => void;
  date: string;
  onDateChange: (date: string) => void;
  category: string;
  onCategoryChange: (category: string) => void;
}

const eventCategories = [
  { value: "all", label: "Todas las categorías" },
  { value: "party", label: "Fiestas" },
  { value: "food", label: "Gastronomía" },
  { value: "culture", label: "Cultura" },
  { value: "sports", label: "Deportes" },
  { value: "meetup", label: "Encuentros" },
  { value: "concert", label: "Conciertos" },
];

const businessCategories = [
  { value: "all", label: "Todas las categorías" },
  { value: "restaurant", label: "Restaurantes" },
  { value: "cafe", label: "Cafés" },
  { value: "bar", label: "Bares" },
  { value: "shop", label: "Tiendas" },
];

const freelancerCategories = [
  { value: "all", label: "Todas las categorías" },
  { value: "home_services", label: "Servicios a domicilio" },
  { value: "repair", label: "Reparaciones" },
  { value: "design_creative", label: "Diseño y creatividad" },
  { value: "beauty_wellness", label: "Belleza y bienestar" },
  { value: "photography", label: "Fotografía" },
  { value: "education_tutoring", label: "Educación" },
  { value: "translation", label: "Traducción" },
  { value: "gardening", label: "Jardinería" },
  { value: "crafts_products", label: "Artesanía" },
  { value: "pet_care", label: "Cuidado de mascotas" },
  { value: "childcare", label: "Cuidado infantil" },
  { value: "consulting", label: "Consultoría" },
  { value: "other", label: "Otros" },
];

const allCategories = [
  { value: "all", label: "Todas las categorías" },
  ...businessCategories.slice(1),
  ...eventCategories.slice(1),
];

export function canKeepCategory(from: DiscoveryType, to: DiscoveryType, value: string) {
  if (value === "all" || from === to) return true;
  if (from === "communities" || to === "communities") return false;
  if (from !== "all" && to !== "all") return false;
  const groups = { all: allCategories, events: eventCategories, business: businessCategories, freelancers: freelancerCategories };
  return groups[to].some(option => option.value === value);
}

const tabs: { value: DiscoveryType; label: string }[] = [
  { value: "all", label: "Todo" },
  { value: "events", label: "Eventos" },
  { value: "business", label: "Negocios" },
  { value: "freelancers", label: "Profesionales" },
];

export default function DiscoveryTabs({
  search = "",
  onSearchChange,
  scope = "",
  onScopeChange,
  onClear,
  activeType,
  communitiesLabel,
  onChange,
  location,
  onLocationChange,
  date,
  onDateChange,
  category,
  onCategoryChange,
}: DiscoveryTabsProps) {
  const t = useTranslations("CommunityDiscover");
  const [showLocationSelector, setShowLocationSelector] =
    useState(false);

  const locationTrigger = useRef<HTMLButtonElement>(null);

  const categories =
    activeType === "communities"
      ? [{ value: "all", label: t("anyCategory") }, ...CommunityDiscoverCategorySchema.options.map(value => ({ value, label: t("categories." + value) }))]
      : activeType === "events"
      ? eventCategories
      : activeType === "business"
        ? businessCategories
        : activeType === "freelancers"
          ? freelancerCategories
        : allCategories;

  const selectedCategory = categories.some(
    (item) => item.value === category
  )
    ? category
    : "all";

  const handleTypeChange = (type: DiscoveryType) => {
    onChange(type);
    setShowLocationSelector(false);
  };

  const visibleTabs = communitiesLabel
    ? [...tabs, { value: "communities" as const, label: communitiesLabel }]
    : tabs;

  const locationLabel = location?.city || t("city");

  const locationButton = (
    <button
      type="button"
      onClick={() =>
        setShowLocationSelector((previous) => !previous)
      }
      aria-expanded={showLocationSelector}
      ref={locationTrigger}
      aria-controls={showLocationSelector ? "discovery-location-panel" : undefined}
      aria-label={t("selectCity", { city: locationLabel })}
      data-variant="secondary" data-size="sm" className={`${controlStyles.button} w-full min-w-0`}
    >
      <MapPin size={17} className="shrink-0 text-veci-muted" />
      <span className="max-w-28 truncate">{locationLabel}</span>
      <ChevronDown
        size={15}
        className={`shrink-0 text-veci-muted transition-transform ${
          showLocationSelector ? "rotate-180" : ""
        }`}
      />
    </button>
  );

  const dateControl = (
    <label className="flex min-h-11 min-w-0 items-center gap-2 rounded-[var(--veci-component-button-radius)] border border-veci-border bg-veci-surface px-3 py-2 transition hover:bg-veci-subtle focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-veci-focus">
      <CalendarDays
        size={17}
        className="shrink-0 text-veci-muted"
      />
      <span className="sr-only">{t("date")}</span>
      <input
        type="date"
        value={date}
        min={new Date().toLocaleDateString("en-CA")}
        onChange={(event) => onDateChange(event.target.value)}
        aria-label={t("date")}
        className="min-w-0 w-full cursor-pointer bg-transparent text-sm font-semibold text-veci-text outline-none"
      />
    </label>
  );

  const categoryControl = (
    <label className="col-span-2 flex min-h-11 min-w-0 items-center gap-2 rounded-[var(--veci-component-button-radius)] border border-veci-border bg-veci-surface px-3 py-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-veci-focus sm:col-span-1">
      <SlidersHorizontal
        size={17}
        className="shrink-0 text-veci-muted"
      />
      <span className="sr-only">{t("category")}</span>
      <select
        value={selectedCategory}
        onChange={(event) => onCategoryChange(event.target.value)}
        aria-label={t("category")}
        className="min-w-0 w-full cursor-pointer appearance-none bg-transparent text-sm font-semibold text-veci-text outline-none"
      >
        {categories.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={15}
        className="shrink-0 text-veci-muted"
      />
    </label>
  );

  const closeLocationSelector = () => {
    setShowLocationSelector(false);
    locationTrigger.current?.focus();
  };

  return (
    <section
      aria-label={t("filters")}
      className="relative z-20 w-full px-4 py-4 sm:px-6 sm:py-6 md:py-8"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 xl:w-fit xl:flex-row xl:items-center xl:rounded-full xl:border xl:border-veci-divider/35 xl:bg-veci-surface/95 xl:p-1.5 xl:shadow-sm">
        <div
          className={`grid grid-cols-2 rounded-2xl border border-veci-divider/40 bg-veci-surface p-1 shadow-sm xl:rounded-full xl:border-0 xl:bg-veci-subtle xl:shadow-none ${communitiesLabel ? "sm:grid-cols-5" : "sm:grid-cols-4"}`}
          role="group"
          aria-label={t("contentType")}
        >
          {visibleTabs.map((tab) => (
            <Button
              key={tab.value}
              size="sm"
              className={tab.value === "communities" ? "col-span-2 sm:col-span-1" : undefined}
              variant={activeType === tab.value ? "primary" : "ghost"}
              onClick={() => handleTypeChange(tab.value)}
              aria-pressed={activeType === tab.value}
            >
              {tab.value === "communities" ? tab.label : t("tabs." + tab.value)}
            </Button>
          ))}
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <input type="search" aria-label={t("sharedSearch")} placeholder={t("sharedSearch")} maxLength={120} value={search} onChange={event => onSearchChange?.(event.target.value)} className="min-h-11 min-w-0 rounded-xl border border-veci-border bg-veci-surface px-3" />
          <div
            className="min-w-0"
            onBlur={(event) => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
                setShowLocationSelector(false);
              }
            }}
            onKeyDown={(event) => {
              if (showLocationSelector && event.key === "Escape" && !event.defaultPrevented) {
                event.stopPropagation();
                closeLocationSelector();
              }
            }}
          >
            {locationButton}

            {showLocationSelector && (
              <>
                <div
                  aria-hidden="true"
                  className="fixed inset-0 z-40 bg-black/20 md:bg-transparent"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={closeLocationSelector}
                />
                <div
                  id="discovery-location-panel"
                  className="absolute left-4 right-4 top-full z-50 mt-1 rounded-2xl border border-veci-divider/45 bg-veci-surface p-4 shadow-xl sm:left-auto sm:right-6 sm:w-[min(420px,calc(100vw-3rem))] md:left-1/2 md:right-auto md:w-[420px] md:-translate-x-1/2"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-veci-text">
                      {t("city")}
                    </h2>
                    <IconButton onClick={closeLocationSelector} label={t("close")} icon={<X />} />
                  </div>

                  <LocationSelector
                    value={location}
                    onChange={(nextLocation) => {
                      onLocationChange(nextLocation);
                      if (nextLocation) closeLocationSelector();
                    }}
                    labels={{ search: t("citySearch"), empty: t("cityEmpty"), failed: t("failed") }}
                    matches={activeType === "communities" ? candidate => communityDiscoverCities.some(city => city.canonicalCityId === "geoapify:" + candidate.placeId) : undefined}
                    compact
                    showMap={false}
                  />

                  {location && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        onLocationChange(null);
                        closeLocationSelector();
                      }}
                      className="mt-3 w-full"
                    >
                      {t("removeCity")}
                    </Button>
                  )}
                  {communitiesLabel && <p className="mt-3 text-xs text-veci-muted"><a className="underline" href="https://www.openstreetmap.org/copyright">{t("attribution")}</a></p>}
                </div>
              </>
            )}
          </div>
          {(activeType === "all" || activeType === "events") && dateControl}
          {categoryControl}
          {communitiesLabel && (activeType === "all" || activeType === "communities") && (
            <select aria-label={t("scope")} value={scope} onChange={event => onScopeChange?.(event.target.value)} className="min-h-11 min-w-0 rounded-xl border border-veci-border bg-veci-surface px-3">
              <option value="">{t("anyScope")}</option>
              {CommunityDiscoverScopeKindSchema.options.map(value => <option key={value} value={value}>{t("scopes." + value)}</option>)}
            </select>
          )}
          {onClear && <Button variant="ghost" onClick={onClear}>{t("clear")}</Button>}
        </div>
      </div>
    </section>
  );
}
