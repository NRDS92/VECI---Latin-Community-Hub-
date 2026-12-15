import { useState } from "react";
import { Pressable } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import { searchGeoapify } from "../../../components/geoapifySearch";
import { FormField, FormSection } from "./EventFormFields";
import { eventFormCopy } from "./copy";
import type { EventLocation, FieldErrors } from "./eventForm";

export default function EventLocationFields({ location, select, error }: {
  location?: EventLocation; select: (location?: EventLocation) => void; error?: FieldErrors["location"];
}) {
  const { color, radius, space } = useTheme();
  const copy = eventFormCopy();
  const [text, setText] = useState(location?.address ?? "");
  const [search, setSearch] = useState("");
  const query = useQuery({ queryKey: ["event-address-search", search], enabled: Boolean(search) && !location,
    queryFn: ({ signal }) => searchGeoapify(search, 5, signal), retry: false });
  const results = (query.data ?? []).flatMap(feature => {
    const city = feature.city || feature.town || feature.village || feature.municipality;
    const { formatted: address, lat: latitude, lon: longitude } = feature;
    return city && address && typeof latitude === "number" && Number.isFinite(latitude) &&
      typeof longitude === "number" && Number.isFinite(longitude) ? [{ city, address, latitude, longitude }] : [];
  });
  const searched = Boolean(search) && search === text.trim() && !location;
  return <FormSection title={copy.location}>
    <FormField required label={copy.address} value={text} error={error} returnKeyType="search"
      onSubmitEditing={() => setSearch(text.trim())}
      onChangeText={value => { setText(value); setSearch(""); select(undefined); }} />
    {location ? <Text variant="metadata">{location.city}</Text> : <Button label={copy.address}
      size="small" variant="secondary" disabled={text.trim().length < 3} loading={searched && query.isFetching}
      onPress={() => searched && query.isError ? void query.refetch() : setSearch(text.trim())} />}
    {searched && query.isError && <Text accessibilityRole="alert">{copy.locationFailed}</Text>}
    {searched && query.isSuccess && !results.length && <Text>{copy.noResults}</Text>}
    {searched && results.map((item, index) => <Pressable key={item.address + index} accessibilityRole="button"
      style={{ minHeight: 48, justifyContent: "center", padding: space[8], borderRadius: radius.md, backgroundColor: color.surface }}
      onPress={() => { select(item); setText(item.address); setSearch(""); }}>
      <Text>{item.address}</Text><Text variant="metadata">{item.city}</Text>
    </Pressable>)}
  </FormSection>;
}
