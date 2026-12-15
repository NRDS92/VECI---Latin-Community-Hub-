import { useState, type ReactNode } from "react";
import { Alert, Image, Linking, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { PublicEvent } from "@ndrs92/contracts";
import { Avatar, Button, Text, useTheme } from "../../../shared/ui/primitives";
import { resolveEventBusinessOrganizer } from "../api/resolveEventBusinessOrganizer";
import { discoveryCategoryLabel, type DiscoveryLocale } from "../../discover/discover.copy";
import { communityDiscoverPath } from "../../discover/communities/useCommunityDiscover";
import type { EventDetailCopy } from "../screens/eventDetail.copy";
import { eventContactLinks, eventCoordinates, eventPlace, eventPrice, staticMapPreview, webUrl, type EventDetail } from "../screens/eventDetail.model";
import EventCard from "./EventCard";

type Icon = keyof typeof Ionicons.glyphMap;

export function openEventLink(url: string, error: string) {
  void Linking.openURL(url).catch(() => Alert.alert(error));
}

export function EventSection({ title, children }: { title: string; children: ReactNode }) {
  const { space } = useTheme();
  return <View style={{ gap: space[8] }}><Text variant="headingSm">{title}</Text>{children}</View>;
}

function MetadataRow({ icon, children }: { icon: Icon; children: ReactNode }) {
  const { color, space } = useTheme();
  return <View style={{ flexDirection: "row", alignItems: "center", gap: space[12] }}>
    <Ionicons name={icon} size={20} color={color.action} />
    <Text style={{ flex: 1 }}>{children}</Text>
  </View>;
}

export function EventIdentity({ event, locale, copy }: { event: EventDetail; locale: DiscoveryLocale; copy: EventDetailCopy }) {
  const { color, space, radius } = useTheme();
  const tags = [
    event.category ? discoveryCategoryLabel(event.category, locale) : undefined,
    event.eventType === "official" ? copy.official : event.eventType === "community" ? copy.communityEvent : undefined,
  ].filter(Boolean);
  return <View style={{ gap: space[8] }}>
    {!!tags.length && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space[8] }}>
      {tags.map(label => <Text key={label} variant="metadata" style={{
        backgroundColor: color.surface, color: color.text, borderRadius: radius.md,
        paddingHorizontal: space[8], paddingVertical: space[4],
      }}>{label}</Text>)}
    </View>}
    <Text variant="headingLg">{event.title}</Text>
  </View>;
}

export function EventOrganizerSection({ event, copy }: { event: EventDetail; copy: EventDetailCopy }) {
  const { color, space, radius } = useTheme();
  const [opening, setOpening] = useState(false);
  const organizer = event.organizer;
  const legacyBusiness = typeof event.businessId === "object" ? event.businessId : undefined;
  const name = organizer?.name || legacyBusiness?.name || event.createdBy?.name;
  if (!name) return null;
  const image = webUrl(organizer?.image || legacyBusiness?.images?.profile || event.createdBy?.profileImage);
  const type = organizer?.type ?? (legacyBusiness?.name ? "business" : undefined);
  const slug = organizer?.slug;
  const canOpen = Boolean(slug?.trim() && (type === "community" || (type === "business" && organizer?.id)));
  const open = async () => {
    if (!slug || opening) return;
    if (type === "community") { router.push(communityDiscoverPath(slug)); return; }
    setOpening(true);
    try {
      if (!organizer?.id) return;
      const canonicalSlug = await resolveEventBusinessOrganizer(organizer.id, slug, event.cityId);
      if (!canonicalSlug) throw new Error("Organizer profile unavailable");
      router.push({ pathname: "/business/public/[slug]", params: { slug: canonicalSlug } });
    } catch {
      Alert.alert(copy.profileUnavailable);
    } finally { setOpening(false); }
  };
  return <Pressable accessibilityRole={canOpen ? "link" : undefined} disabled={!canOpen || opening}
    accessibilityState={{ busy: opening }} onPress={canOpen ? () => void open() : undefined}
    style={{ borderRadius: radius.lg, backgroundColor: color.surface, padding: space[12],
      flexDirection: "row", alignItems: "center", gap: space[12] }}>
    <Avatar source={image} initials={name.trim()[0]?.toUpperCase()} />
    <View style={{ flex: 1 }}>
      <Text variant="metadata">{type ? copy[type] : copy.organizer}</Text>
      <Text variant="controlStrong">{name}</Text>
    </View>
    {canOpen && <Ionicons name="chevron-forward" size={20} color={color.muted} />}
  </Pressable>;
}

export function EventQuickInfo({ event, locale, copy }: { event: EventDetail; locale: string; copy: EventDetailCopy }) {
  const { space } = useTheme();
  const start = Date.parse(event.dateStart ?? "");
  const end = Date.parse(event.dateEnd ?? "");
  const format = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  const date = Number.isFinite(start) ? format.format(start) + (end > start ? " – " + format.format(end) : "") : undefined;
  const place = eventPlace(event.address, event.cityId);
  const price = eventPrice(event.price, locale, copy.free, copy.paid);
  if (!date && !place && !price) return null;
  return <View style={{ gap: space[8] }}>
    {!!date && <MetadataRow icon="calendar-outline">{date}</MetadataRow>}
    {!!place && <MetadataRow icon="location-outline">{place}</MetadataRow>}
    {!!price && <MetadataRow icon="pricetag-outline">{price}</MetadataRow>}
  </View>;
}

export function EventPrimaryActions({ ticket, copy, authenticated, attending, busy, onAttend }: {
  ticket?: string; copy: EventDetailCopy; authenticated: boolean; attending: boolean; busy: boolean; onAttend: () => void;
}) {
  const { space } = useTheme();
  return <View style={{ gap: space[8] }}>
    {!!ticket && <Button label={copy.tickets} onPress={() => openEventLink(ticket, copy.failed)} />}
    <Button label={!authenticated ? copy.login : attending ? copy.going : copy.attend}
      variant={ticket || attending ? "secondary" : "primary"} loading={busy} onPress={onAttend} />
  </View>;
}

export function EventAbout({ description, copy }: { description?: string; copy: EventDetailCopy }) {
  return description?.trim() ? <EventSection title={copy.about}><Text>{description}</Text></EventSection> : null;
}

export function EventNotes({ items, copy }: { items?: string[]; copy: EventDetailCopy }) {
  const notes = items?.filter(note => typeof note === "string" && note.trim()) ?? [];
  if (!notes.length) return null;
  return <EventSection title={copy.goodToKnow}>
    {notes.map((note, index) => <MetadataRow key={index} icon="checkmark-circle-outline">{note}</MetadataRow>)}
  </EventSection>;
}

const contactIcons: Partial<Record<string, Icon>> = {
  instagram: "logo-instagram", whatsapp: "logo-whatsapp", email: "mail-outline",
  phone: "call-outline", website: "globe-outline",
};

export function EventContactActions({ event, ticket, copy }: { event: EventDetail; ticket?: string; copy: EventDetailCopy }) {
  const { space } = useTheme();
  const channels = eventContactLinks(event.contact, event.links, ticket);
  if (!channels.length) return null;
  const labels: Record<string, string> = { instagram: "Instagram", whatsapp: "WhatsApp",
    email: copy.email, phone: copy.phone, website: copy.website };
  return <EventSection title={copy.contact}>
    {channels.map(channel => <Pressable accessibilityRole="link" key={channel.url}
      onPress={() => openEventLink(channel.url, copy.failed)} style={{ minHeight: 48, justifyContent: "center", paddingVertical: space[4] }}>
      <MetadataRow icon={contactIcons[channel.key] ?? "link-outline"}>
        {"label" in channel && channel.label ? channel.label : labels[channel.key] ?? copy.website}
      </MetadataRow>
    </Pressable>)}
  </EventSection>;
}

export function EventLocation({ event, copy }: { event: Pick<EventDetail, "location" | "address" | "cityId">; copy: Pick<EventDetailCopy, "location" | "directions" | "mapUnavailable" | "failed"> }) {
  const { color, radius } = useTheme();
  const [failedMap, setFailedMap] = useState<string>();
  const point = eventCoordinates(event.location);
  const address = event.address?.trim();
  if (!point && !address) return null;
  const place = eventPlace(address, event.cityId);
  const destination = point ? point.lat + "," + point.lng : [address, event.cityId].filter(Boolean).join(", ");
  const directions = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(destination);
  const image = point && staticMapPreview(point);
  return <EventSection title={copy.location}>
    {image && (image !== failedMap ? <Pressable accessibilityRole="link" accessibilityLabel={copy.directions}
      onPress={() => openEventLink(directions, copy.failed)}>
      <Image source={{ uri: image }} resizeMode="cover" onError={() => setFailedMap(image)}
        style={{ width: "100%", aspectRatio: 2.2, borderRadius: radius.md, backgroundColor: color.surface }} />
    </Pressable> : <Text variant="metadata">{copy.mapUnavailable}</Text>)}
    {!!place && <MetadataRow icon="location-outline">{place}</MetadataRow>}
    <Button label={copy.directions} onPress={() => openEventLink(directions, copy.failed)} variant="secondary" size="small" />
  </EventSection>;
}

export function EventRelated({ events, copy, toggle, isFavorite }: {
  events: PublicEvent[]; copy: EventDetailCopy; toggle: (id: string) => void; isFavorite: (id: string) => boolean;
}) {
  const { space } = useTheme();
  const { width } = useWindowDimensions();
  if (!events.length) return null;
  return <EventSection title={copy.related}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[8] }}>
      {events.map(item => <View key={item.id} style={{ width: Math.min(width * 0.75, 320) }}>
        <EventCard item={{ ...item, _id: item.id, createdBy: item.organizer }} labelMode="category"
          onToggle={toggle} isFavorite={isFavorite(item.id)} />
      </View>)}
    </ScrollView>
  </EventSection>;
}
