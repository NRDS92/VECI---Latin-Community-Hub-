
"use client";

import { useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  MapPin,
  SlidersHorizontal,
  X,
} from "lucide-react";

import type { DiscoveryType } from "./Discovery";
import type { LocationData } from "@/features/location/location.types";
import LocationSelector from "@/components/location/LocationSelector";

interface DiscoveryTabsProps {
  activeType: DiscoveryType;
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

const tabs: { value: DiscoveryType; label: string }[] = [
  { value: "all", label: "Todo" },
  { value: "events", label: "Eventos" },
  { value: "business", label: "Negocios" },
  { value: "freelancers", label: "Profesionales" },
];

export default function DiscoveryTabs({
  activeType,
  onChange,
  location,
  onLocationChange,
  date,
  onDateChange,
  category,
  onCategoryChange,
}: DiscoveryTabsProps) {
  const [showLocationSelector, setShowLocationSelector] =
    useState(false);

  const locationTrigger = useRef<HTMLButtonElement>(null);

  const categories =
    activeType === "events"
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
    onCategoryChange("all");
  };

  const locationLabel = location?.city || "Ciudad";

  const locationButton = (
    <button
      type="button"
      onClick={() =>
        setShowLocationSelector((previous) => !previous)
      }
      aria-expanded={showLocationSelector}
      ref={locationTrigger}
      aria-controls={showLocationSelector ? "discovery-location-panel" : undefined}
      aria-label={`Seleccionar ciudad. Actual: ${locationLabel}`}
      className="flex min-h-11 w-full min-w-0 items-center justify-center gap-2 rounded-full border border-veci-border bg-veci-surface px-3 py-2.5 text-sm font-medium text-veci-text transition hover:bg-veci-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-veci-focus"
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
    <label className="flex min-h-11 min-w-0 items-center gap-2 rounded-full border border-veci-border bg-veci-surface px-3 py-2.5 transition hover:bg-veci-subtle focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-veci-focus">
      <CalendarDays
        size={17}
        className="shrink-0 text-veci-muted"
      />
      <span className="sr-only">Filtrar por fecha</span>
      <input
        type="date"
        value={date}
        min={new Date().toLocaleDateString("en-CA")}
        onChange={(event) => onDateChange(event.target.value)}
        aria-label="Filtrar eventos por fecha"
        className="min-w-0 w-full cursor-pointer bg-transparent text-sm font-medium text-veci-text outline-none"
      />
    </label>
  );

  const categoryControl = (
    <label className="col-span-2 flex min-h-11 min-w-0 items-center gap-2 rounded-full border border-veci-border bg-veci-surface px-3 py-2.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-veci-focus sm:col-span-1">
      <SlidersHorizontal
        size={17}
        className="shrink-0 text-veci-muted"
      />
      <span className="sr-only">Filtrar por categoría</span>
      <select
        value={selectedCategory}
        onChange={(event) => onCategoryChange(event.target.value)}
        aria-label="Filtrar por categoría"
        className="min-w-0 w-full cursor-pointer appearance-none bg-transparent text-sm font-medium text-veci-text outline-none"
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
      aria-label="Filtros de descubrimiento"
      className="relative z-20 w-full px-4 py-4 sm:px-6 sm:py-6 md:py-8"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 xl:w-fit xl:flex-row xl:items-center xl:rounded-full xl:border xl:border-veci-divider/35 xl:bg-veci-surface/95 xl:p-1.5 xl:shadow-sm">
        <div
          className="grid grid-cols-2 rounded-2xl border border-veci-divider/40 bg-veci-surface p-1 shadow-sm sm:grid-cols-4 xl:rounded-full xl:border-0 xl:bg-veci-subtle xl:shadow-none"
          role="group"
          aria-label="Tipo de contenido"
        >
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => handleTypeChange(tab.value)}
              aria-pressed={activeType === tab.value}
              className={`min-h-11 rounded-xl px-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-veci-focus sm:px-4 xl:rounded-full ${
                activeType === tab.value
                  ? "bg-veci-action text-veci-on-action shadow-sm"
                  : "text-veci-muted hover:bg-veci-subtle hover:text-veci-text"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)] xl:grid-cols-[auto_10rem_13rem]">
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
                      ¿Dónde quieres descubrir?
                    </h2>
                    <button
                      type="button"
                      onClick={closeLocationSelector}
                      aria-label="Cerrar"
                      className="rounded-full p-2 text-veci-muted transition hover:bg-veci-subtle hover:text-veci-text"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <LocationSelector
                    value={location}
                    onChange={(nextLocation) => {
                      onLocationChange(nextLocation);
                      if (nextLocation) closeLocationSelector();
                    }}
                    compact
                    showMap={false}
                  />

                  {location && (
                    <button
                      type="button"
                      onClick={() => {
                        onLocationChange(null);
                        closeLocationSelector();
                      }}
                      className="mt-3 w-full rounded-xl border border-veci-divider/45 px-4 py-2.5 text-sm font-medium text-veci-text transition hover:bg-veci-subtle"
                    >
                      Quitar ciudad
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
          {dateControl}
          {categoryControl}
        </div>
      </div>
    </section>
  );
}
