import type { ReactNode } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { PublicBusiness } from "@ndrs92/contracts";
import { Avatar, IconButton, Text, useTheme } from "../../../shared/ui/primitives";
import { discoveryCategoryLabel } from "../../discover/discover.copy";
import { communityLocale } from "../../discover/communities/communityDiscover.copy";
import { EventGallery, EventHero } from "../../events/components/EventDetailMedia";
import { EventSection, openEventLink } from "../../events/components/EventDetailSections";
import { eventContactLinks, eventImages, webUrl } from "../../events/screens/eventDetail.model";
import { businessCopy } from "../businessDetail.copy";
export { default as BusinessOpeningHours } from "./BusinessOpeningHours";
export { default as BusinessLocation } from "./BusinessLocation";

export function BusinessHero({ business, top, back, share }: {
  business: PublicBusiness; top: number; back: () => void; share: () => void;
}) {
  return <EventHero image={webUrl(business.coverImage) ?? webUrl(business.image)} copy={businessCopy()}
    top={top} back={back} share={share} />;
}

export function BusinessIdentity({ business, social }: { business: PublicBusiness; social?: ReactNode }) {
  const { color, radius, space } = useTheme();
  const copy = businessCopy();
  const locale = communityLocale();
  const category = discoveryCategoryLabel(business.subCategory ?? business.category, locale);
  return <View style={{ gap: space[8] }}>
    <View style={{ alignSelf: "flex-start", marginTop: -space[32], padding: space[4],
      borderRadius: radius.full, backgroundColor: color.canvas }}>
      <Avatar size="lg" initials={business.name.trim()[0]?.toUpperCase()} source={webUrl(business.image)} />
    </View>
    <Text variant="headingLg">{business.name}</Text>
    <Text variant="controlStrong" style={{ color: color.action }}>{category}</Text>
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space[8] }}>
      <Text variant="metadata">{[business.cityId, business.country].filter(Boolean).join(", ")}</Text>
      {Number.isSafeInteger(business.followersCount) && business.followersCount >= 0 &&
        <Text variant="metadata">{copy.followers} · {business.followersCount.toLocaleString(locale)}</Text>}
    </View>
    {social}
  </View>;
}

const icons = { website: "globe-outline", instagram: "logo-instagram", whatsapp: "logo-whatsapp", email: "mail-outline", phone: "call-outline" } as const;

export function BusinessContact({ business }: { business: PublicBusiness }) {
  const { space } = useTheme();
  const copy = businessCopy();
  const labels = { website: copy.website, instagram: "Instagram", whatsapp: "WhatsApp", email: copy.email, phone: copy.phone };
  const links = eventContactLinks({
    ...business.contact,
    website: undefined,
    instagram: business.contact.instagram?.trim() || business.instagram,
    whatsapp: business.contact.whatsapp?.trim() || business.whatsapp,
  }, undefined);
  const website = webUrl(business.contact.website) ?? webUrl(business.website);
  const sortedKeys = ["website", "instagram", "email", "whatsapp", "phone"] as const;
  const methods = sortedKeys.flatMap(key => {
    const url = key === "website" ? website : links.find(link => link.key === key)?.url;
    return url ? [{ key, url }] : [];
  });
  if (!methods.length) return null;
  return <EventSection title={copy.contact}>
    <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: space[8] }}>
      {methods.map(({ key, url }) => {
        return <IconButton key={key} accessibilityLabel={labels[key]} variant="secondary"
          onPress={() => openEventLink(url, copy.failed)}
          renderIcon={tint => <Ionicons name={icons[key]} size={23} color={tint} />} />;
      })}
    </View>
  </EventSection>
}

export function BusinessAbout({ description }: { description?: string }) {
  return description?.trim() ? <EventSection title={businessCopy().about}><Text>{description}</Text></EventSection> : null;
}

export function BusinessGallery({ gallery }: { gallery: string[] }) {
  return <EventGallery images={eventImages(gallery)} copy={businessCopy()} />;
}
