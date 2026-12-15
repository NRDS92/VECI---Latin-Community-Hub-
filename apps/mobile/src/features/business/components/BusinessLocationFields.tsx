import { useState } from "react";
import { Keyboard, Pressable } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { searchGeoapify } from "../../../components/geoapifySearch";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import { FormField } from "../../events/create/EventFormFields";
import { useBusinessFormCopy } from "../business-form.copy";
import { completeLocation } from "../business-form.helpers";
import type { BusinessLocation } from "../business-form.types";
import { BusinessFieldError, FormSection } from "./BusinessFormFields";

export default function BusinessLocationFields({ value, select, required, error }: {
  value?: BusinessLocation; select: (value?: BusinessLocation) => void; required: boolean; error?: boolean;
}) {
  const copy = useBusinessFormCopy();
  const { color, radius, space } = useTheme();
  const [text, setText] = useState(value?.address ?? "");
  const [search, setSearch] = useState("");
  const query = useQuery({ queryKey: ["business-address", search], enabled: Boolean(search),
    queryFn: ({ signal }) => searchGeoapify(search, 5, signal), retry: false });
  const results = (query.data ?? []).flatMap(feature => {
    const city = [feature.city, feature.town, feature.village, feature.municipality].find(item => item?.trim());
    if (!city || !feature.country || !feature.formatted || feature.lat === undefined || feature.lon === undefined) return [];
    const result = { cityId: city.trim(), country: feature.country.trim(), address: feature.formatted.trim(),
      latitude: feature.lat, longitude: feature.lon };
    return completeLocation(result) ? [result] : [];
  });
  function find() {
    if (text.trim().length < 3) return;
    Keyboard.dismiss();
    if (search === text.trim()) void query.refetch();
    else setSearch(text.trim());
  }
  return <FormSection title={copy.location}>
    <FormField required={required} label={copy.address} value={text} returnKeyType="search" onSubmitEditing={find}
      onChangeText={next => { setText(next); setSearch(""); select(undefined); }} />
    <BusinessFieldError message={error ? copy.results : undefined} />
    {value ? <Text variant="metadata">{value.cityId + " · " + value.country}</Text> : <Button label={copy.search}
      variant="secondary" size="small" loading={Boolean(search) && query.isFetching} disabled={text.trim().length < 3} onPress={find} />}
    {search && query.isError && <BusinessFieldError message={copy.lookupFailed} />}
    {search && query.isSuccess && !results.length && <Text variant="metadata">{copy.results}</Text>}
    {search && results.map((item, index) => <Pressable key={item.address + index} accessibilityRole="button"
      style={{ minHeight: 48, justifyContent: "center", padding: space[8], borderRadius: radius.md, backgroundColor: color.surface }}
      onPress={() => { select(item); setText(item.address); setSearch(""); }}>
      <Text>{item.address}</Text><Text variant="metadata">{item.cityId + " · " + item.country}</Text>
    </Pressable>)}
  </FormSection>;
}
