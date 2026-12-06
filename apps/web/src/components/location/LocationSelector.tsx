"use client";

import {
ChangeEvent,
useRef,
useState,
} from "react";

import type {
LocationData,
LocationSelectionData,
} from "@/features/location/location.types";

import {
locationService,
} from "@/features/location/location.service";

import LocationMapClient from "@/components/location/LocationMapClient";

interface LocationSelectorProps {
value: LocationSelectionData | null;
onChange: (location: LocationData | null) => void;
disabled?: boolean;
compact?: boolean;
showMap?: boolean;
matches?: (location: LocationData) => boolean;
labels?: { search: string; empty: string; failed: string; selected?: string; change?: string; mapEmpty?: string };
}

export default function LocationSelector({
value,
onChange,
disabled = false,
compact = false,
showMap = true,
matches,
labels,
}: LocationSelectorProps) {
const [query, setQuery] = useState("");
const [results, setResults] = useState<LocationData[]>([]);
const [loading, setLoading] = useState(false);
const [error, setError] = useState<string | null>(null);

const searchRequestId = useRef(0);
const coordinates = value &&
  typeof value.latitude === "number" &&
  Number.isFinite(value.latitude) &&
  typeof value.longitude === "number" &&
  Number.isFinite(value.longitude)
    ? [value.longitude, value.latitude] as [number, number]
    : null;

const handleSearch = async (
event: ChangeEvent<HTMLInputElement>
) => {
const nextQuery = event.target.value;


setQuery(nextQuery);
setError(null);

const normalizedQuery = nextQuery.trim();
const requestId = ++searchRequestId.current;

if (normalizedQuery.length < 3) {
  setResults([]);
  setLoading(false);
  return;
}

try {
  setLoading(true);

  const locations = await locationService.search(
    normalizedQuery
  );

  if (requestId !== searchRequestId.current) {
    return;
  }

  const visibleLocations = matches ? locations.filter(matches) : locations;
  setResults(visibleLocations);
  if (visibleLocations.length === 0) {
    setError(labels?.empty ?? "No complete location found. Add the city and country to your search.");
  }
} catch (error) {
  if (requestId !== searchRequestId.current) {
    return;
  }

  console.error("Location search failed:", error);
  setResults([]);
  setError(labels?.failed ?? "Unable to search locations.");
} finally {
  if (requestId === searchRequestId.current) {
    setLoading(false);
  }
}


};

const handleSelect = (location: LocationData) => {
searchRequestId.current++;


onChange(location);
setQuery("");
setResults([]);
setError(null);
setLoading(false);


};

const handleClear = () => {
searchRequestId.current++;


onChange(null);
setQuery("");
setResults([]);
setError(null);
setLoading(false);


};

return (
<div className={compact ? "space-y-3" : "space-y-4"}>
{/* SEARCH */} <div className="relative"> <label
       htmlFor="location-search"
       className="mb-2 block text-sm font-medium text-veci-text"
     >
{labels?.search ?? (compact ? "Buscar ciudad" : "Search location")} </label>

    <div className="relative">
      <input
        id="location-search"
        type="text"
        value={value ? value.formattedAddress : query}
        onChange={handleSearch}
        disabled={disabled || Boolean(value)}
        placeholder={
          labels?.search ?? (compact
            ? "Buscar una ciudad..."
            : "Search for a city or address...")
        }
        autoComplete="off"
        className="w-full rounded-xl border border-veci-border px-4 py-3 pr-12 outline-none transition focus:border-veci-focus focus:ring-2 focus:ring-veci-focus/35 disabled:bg-veci-subtle"
      />

      {loading && (
        <div className="absolute right-4 top-1/2 -translate-y-1/2">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-veci-border border-t-veci-action" />
        </div>
      )}
    </div>

    {/* RESULTS */}
    {results.length > 0 && (
      <div className="absolute left-0 right-0 z-50 mt-2 max-h-64 overflow-y-auto rounded-xl border border-veci-divider/45 bg-veci-surface shadow-lg">
        {results.map((location) => (
          <button
            key={location.placeId}
            type="button"
            disabled={disabled}
            onClick={() => handleSelect(location)}
            className="block w-full border-b border-veci-divider/25 px-4 py-3 text-left transition last:border-b-0 hover:bg-veci-subtle disabled:opacity-50"
          >
            <div className="font-medium text-veci-text">
              {location.city}
            </div>

            <div className="mt-1 text-sm text-veci-muted">
              {location.formattedAddress}
            </div>
          </button>
        ))}
      </div>
    )}
  </div>

  {/* ERROR */}
  {error && (
    <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
      {error}
    </div>
  )}

  {/* SELECTED LOCATION */}
  {value && (
    <div className="space-y-4">
      <div className="rounded-xl border border-veci-divider/45 bg-veci-subtle p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-veci-muted">
              {labels?.selected ?? (compact ? "Ciudad seleccionada" : "Selected location")}
            </p>

            <p className="mt-1 font-semibold text-veci-text">
              {value.city}
            </p>

            {!compact && (
              <>
                <p className="mt-1 text-sm text-veci-muted">
                  {value.formattedAddress}
                </p>

                <p className="mt-1 text-sm text-veci-muted">
                  {value.country}
                  {value.state ? ` · ${value.state}` : ""}
                </p>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={handleClear}
            disabled={disabled}
            className="shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-veci-muted transition hover:bg-veci-surface hover:text-veci-text disabled:opacity-50"
          >
            {labels?.change ?? (compact ? "Cambiar" : "Change")}
          </button>
        </div>
      </div>

      {/* MAP */}
      {showMap && coordinates && value && (
        <div className="overflow-hidden rounded-xl border border-veci-divider/45">
          <LocationMapClient
            coordinates={coordinates}
            address={value.formattedAddress}
            title={value.city}
          />
        </div>
      )}
    </div>
  )}

  {/* EMPTY STATE */}
  {!value && !loading && !compact && (
    <div className="relative h-64 overflow-hidden rounded-xl border border-dashed border-veci-border bg-veci-subtle">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-veci-surface shadow-sm">
            <span className="text-2xl">🗺️</span>
          </div>

          <p className="font-medium text-veci-text">
            {labels?.mapEmpty ?? "Select a location"}
          </p>

          {!labels?.mapEmpty && <p className="mt-1 text-sm text-veci-muted">Search for a city or address above.</p>}
        </div>
      </div>
    </div>
  )}
</div>


);
}
