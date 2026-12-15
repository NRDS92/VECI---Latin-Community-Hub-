import { router } from "expo-router";
import type { PublicBusiness } from "@ndrs92/contracts";
import DiscoveryCardBase from "../../discover/components/DiscoveryCardBase";
import type { FloatingCardLabelMode } from "../../discover/components/FloatingCardLabel";
import { discoveryCategoryLabel } from "../../discover/discover.copy";
import { communityLocale } from "../../discover/communities/communityDiscover.copy";

export default function BusinessCard({ item, labelMode }: { item: PublicBusiness; labelMode?: FloatingCardLabelMode }) {
  const locale = communityLocale();
  const category = discoveryCategoryLabel(item.subCategory || item.category, locale);
  const isFood = item.category === "food" || ["restaurant", "cafe", "bar", "bakery"].includes(item.subCategory ?? "");
  const rating = item.rating?.count ? `★ ${item.rating.average.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} (${item.rating.count})` : undefined;
  return <DiscoveryCardBase type="business" title={item.name} image={item.coverImage} secondaryImage={item.image}
    labelMode={labelMode} categoryLabel={category} metadata={[category, item.cityId]}
    details={[isFood ? item.priceRange : undefined, rating]}
    onOpen={item.slug?.trim() ? () => router.push({ pathname: "/business/public/[slug]", params: { slug: item.slug } }) : undefined} />;
}
