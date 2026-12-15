import { router } from "expo-router";
import DiscoveryCardBase from "../../discover/components/DiscoveryCardBase";
import type { FloatingCardLabelMode } from "../../discover/components/FloatingCardLabel";
import { discoveryCategoryLabel } from "../../discover/discover.copy";
import { communityLocale } from "../../discover/communities/communityDiscover.copy";

type Props = {
  labelMode?: FloatingCardLabelMode;
  showSchedule?: boolean;
  item: {
    _id: string; title: string; images?: string[]; category?: string; cityId?: string;
    dateStart: string; eventType?: string; address?: string;
    businessId?: { name?: string; category?: string };
    createdBy?: { name?: string };
  };
  onToggle: (id: string) => void;
  isFavorite: boolean;
};

const official = { en: "Official", es: "Oficial", de: "Offiziell" };

export default function EventCard({ item, onToggle, isFavorite, labelMode, showSchedule = false }: Props) {
  const locale = communityLocale();
  const category = item.category ? discoveryCategoryLabel(item.category, locale) : undefined;
  const date = new Date(item.dateStart);
  const dateLabel = Number.isNaN(date.getTime()) ? undefined
    : showSchedule ? date.toLocaleString(locale) : date.toLocaleDateString(locale);
  const business = item.eventType === "official" ? item.businessId : undefined;
  return <DiscoveryCardBase type="event" title={item.title} image={item.images?.[0]}
    labelMode={labelMode ?? false} categoryLabel={category}
    metadata={[category, item.cityId, dateLabel]}
    details={[item.eventType === "official" ? official[locale] : undefined, business?.name ?? item.createdBy?.name, business?.category, showSchedule ? item.address : undefined]}
    onOpen={() => router.push({ pathname: "/event/[id]", params: { id: item._id } })}
    favorite={{ selected: isFavorite, toggle: () => onToggle(item._id) }} />;
}
