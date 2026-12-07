"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CommunityDiscoverCategorySchema } from "@ndrs92/contracts";
import {
  BriefcaseBusiness, CalendarDays, ChevronDown, LayoutGrid, MapPin, RotateCcw, Search,
  SlidersHorizontal, Store, UsersRound, X,
} from "lucide-react";
import { Button } from "@/components/ui/primitives/Button";
import { IconButton } from "@/components/ui/primitives/IconButton";
import controlStyles from "@/components/ui/primitives/primitives.module.css";
import LocationSelector from "@/components/location/LocationSelector";
import { communityDiscoverCities } from "@/features/discover/communityDiscoverCities";
import type { LocationData } from "@/features/location/location.types";
import type { DiscoveryType } from "./Discovery";
import styles from "./DiscoveryTabs.module.css";

interface DiscoveryTabsProps {
  search?: string;
  onSearchChange?: (value: string) => void;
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

const eventCategories = ["party", "food", "culture", "sports", "meetup", "concert"];
const businessCategories = ["restaurant", "cafe", "bar", "shop"];
const freelancerCategories = [
  "home_services", "repair", "design_creative", "beauty_wellness", "photography",
  "education_tutoring", "translation", "gardening", "crafts_products", "pet_care", "childcare", "consulting", "other",
];
const categoriesByType: Record<DiscoveryType, readonly string[]> = {
  all: [...businessCategories, ...eventCategories],
  events: eventCategories,
  business: businessCategories,
  freelancers: freelancerCategories,
  communities: CommunityDiscoverCategorySchema.options,
};

export function canKeepCategory(from: DiscoveryType, to: DiscoveryType, value: string) {
  if (value === "all" || from === to) return true;
  if (from === "communities" || to === "communities") return false;
  return (from === "all" || to === "all") && categoriesByType[to].includes(value);
}

const tabs = [
  { value: "all", icon: LayoutGrid },
  { value: "events", icon: CalendarDays },
  { value: "business", icon: Store },
  { value: "freelancers", icon: BriefcaseBusiness },
  { value: "communities", icon: UsersRound },
] as const;

export default function DiscoveryTabs({
  search = "", onSearchChange, onClear, activeType, communitiesLabel, onChange,
  location, onLocationChange, date, onDateChange, category, onCategoryChange,
}: DiscoveryTabsProps) {
  const t = useTranslations("CommunityDiscover");
  const e = useTranslations("EventManagement.categories");
  const f = useTranslations("Freelancer.categories");
  const [showLocationSelector, setShowLocationSelector] = useState(false);
  const [today] = useState(() => new Date().toLocaleDateString("en-CA"));
  const locationTrigger = useRef<HTMLButtonElement>(null);

  const visibleTabs = communitiesLabel ? tabs : tabs.slice(0, -1);
  const hasDate = activeType === "all" || activeType === "events";
  const categories = categoriesByType[activeType];
  const selectedCategory = categories.includes(category) ? category : "all";
  const locationLabel = location?.city || t("filterCity");

  function categoryLabel(value: string) {
    if (activeType === "communities") return t("categories." + value);
    if (activeType === "freelancers") return f(value);
    return businessCategories.includes(value) ? t("businessFilters." + value) : e(value);
  }

  function closeLocationSelector() {
    setShowLocationSelector(false);
    locationTrigger.current?.focus();
  }

  return (
    <section aria-label={t("filters")} className="relative z-20 w-full px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
      <div className={styles.container}>
        <div className={styles.tabs} data-communities={Boolean(communitiesLabel)} role="group" aria-label={t("contentType")}>
          {visibleTabs.map(({ value, icon: Icon }) => {
            const label = value === "communities" ? communitiesLabel : t("tabs." + value);
            return (
              <Button key={value} size="sm" className={styles.tab} aria-label={label}
                variant={activeType === value ? "primary" : "ghost"}
                aria-pressed={activeType === value}
                onClick={() => { onChange(value); setShowLocationSelector(false); }}>
                <Icon size={20} aria-hidden="true" />
                <span className={styles.fullLabel}>{label}</span>
                <span className={styles.compactLabel}>{t("compactTabs." + value)}</span>
              </Button>
            );
          })}
        </div>

        <div className={styles.controls} data-date={hasDate} data-reset={Boolean(onClear)}>
          <label className={styles.search}>
            <Search size={18} aria-hidden="true" className={styles.icon} />
            <input type="search" aria-label={t("sharedSearch")} placeholder={t("sharedSearch")} maxLength={120}
              value={search} onChange={event => onSearchChange?.(event.target.value)} />
          </label>
          <div className={styles.city}
            onBlur={event => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setShowLocationSelector(false);
            }}
            onKeyDown={event => {
              if (showLocationSelector && event.key === "Escape" && !event.defaultPrevented) {
                event.stopPropagation();
                closeLocationSelector();
              }
            }}>
            <button type="button" ref={locationTrigger} data-variant="secondary" data-size="sm"
              className={controlStyles.button + " " + styles.cityButton} aria-expanded={showLocationSelector}
              aria-controls={showLocationSelector ? "discovery-location-panel" : undefined}
              aria-label={t("selectCity", { city: locationLabel })} title={locationLabel}
              onClick={() => setShowLocationSelector(value => !value)}>
              <MapPin size={18} aria-hidden="true" className={styles.icon} />
              <span className="min-w-0 flex-1 truncate text-left">{locationLabel}</span>
              <ChevronDown size={15} aria-hidden="true" className={styles.icon + " transition-transform " + (showLocationSelector ? "rotate-180" : "")} />
            </button>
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
                      {t("filterCity")}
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

          {hasDate && <label className={styles.picker} data-active={Boolean(date)} title={date || t("date")}>
            <CalendarDays size={18} aria-hidden="true" className={styles.icon} />
            <input type="date" min={today} value={date} aria-label={t("date")}
              onChange={event => onDateChange(event.target.value)} />
          </label>}

          <label className={styles.picker} data-active={selectedCategory !== "all"}
            title={selectedCategory === "all" ? t("anyCategory") : categoryLabel(selectedCategory)}>
            <SlidersHorizontal size={18} aria-hidden="true" className={styles.icon} />
            <select value={selectedCategory} onChange={event => onCategoryChange(event.target.value)} aria-label={t("category")}>
              <option value="all">{t("anyCategory")}</option>
              {categories.map(value => <option key={value} value={value}>{categoryLabel(value)}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" className={styles.chevron} />
          </label>

          {onClear && <IconButton variant="secondary" className={styles.reset} label={t("clear")} title={t("clear")}
            onClick={() => { setShowLocationSelector(false); onClear(); }} icon={<RotateCcw />} />}
        </div>
      </div>
    </section>
  );
}
