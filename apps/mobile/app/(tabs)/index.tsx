import { useLocalSearchParams } from "expo-router";
import { BusinessCategorySchema } from "@ndrs92/contracts";
import DiscoverScreen from "../../src/features/discover/DiscoverScreen";

export default function Discover() {
  const { businessCity, businessCategory } = useLocalSearchParams<{ businessCity?: string; businessCategory?: string }>();
  const city = typeof businessCity === "string" ? businessCity.trim() || undefined : undefined;
  const parsed = BusinessCategorySchema.safeParse(businessCategory);
  const category = parsed.success ? parsed.data : undefined;
  return <DiscoverScreen key={JSON.stringify([city, category])} initialTab={city || category ? "businesses" : "all"}
    initialCity={city ?? (category ? null : undefined)} initialCategory={category} />;
}