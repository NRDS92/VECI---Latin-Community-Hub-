import { ActivityIndicator, ScrollView, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import type { PublicBusiness } from "@ndrs92/contracts";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import BusinessCard from "./BusinnessCard";
import { useRelatedBusinesses } from "../hooks/useRelatedBusinesses";
import { businessCopy } from "../businessDetail.copy";

export default function RelatedBusinesses({ business }: { business: PublicBusiness }) {
  const copy = businessCopy();
  const { city, similar, cityItems, similarItems } = useRelatedBusinesses(business);
  return <>
    {!!business.cityId && <BusinessCarousel title={copy.moreIn + " " + business.cityId}
      items={cityItems} pending={city.isPending} error={city.isError} retry={() => void city.refetch()}
      seeAll={() => router.push({ pathname: "/(tabs)", params: { businessCity: business.cityId } })} />}
    <BusinessCarousel title={copy.similar}
      items={similarItems} pending={similar.isPending} error={similar.isError} retry={() => void similar.refetch()}
      seeAll={() => router.push({ pathname: "/(tabs)", params: { businessCategory: business.category } })} />
  </>;
}

function BusinessCarousel({ title, items, pending, error, retry, seeAll }: {
  title: string; items: PublicBusiness[]; pending: boolean; error: boolean; retry: () => void; seeAll: () => void;
}) {
  const { color, space } = useTheme();
  const { width } = useWindowDimensions();
  const copy = businessCopy();
  if (!items.length && !pending && !error) return null;
  return <View style={{ gap: space[8] }}>
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text variant="headingSm" style={{ flex: 1 }}>{title}</Text>
      {!!items.length && <Button label={copy.all} variant="ghost" size="small" onPress={seeAll} />}
    </View>
    {pending ? <ActivityIndicator color={color.action} accessibilityLabel={copy.loading} />
      : error && !items.length ? <><Text accessibilityRole="alert">{copy.recommendationsFailed}</Text>
        <Button label={copy.retry} size="small" variant="secondary" onPress={retry} /></>
      : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[12] }}>
        {items.map(item => <View key={item.id} style={{ width: Math.min(width * 0.72, 300) }}>
          <BusinessCard item={item} labelMode="category" />
        </View>)}
      </ScrollView>}
  </View>;
}
