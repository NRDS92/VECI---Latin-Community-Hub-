import { useEffect, useRef } from "react";
import { ActivityIndicator, Alert, ScrollView, Share, StatusBar, useColorScheme, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import { useFloatingTabBarScrollInset } from "../../../shared/navigation/FloatingTabBar";
import { useAuth } from "../../../shared/context/AuthContext";
import { communityLocale } from "../../discover/communities/communityDiscover.copy";
import { useFavorites } from "../../discover/hoooks/useFavorites";
import { getRelatedPublicEvents } from "../api/getRelatedPublicEvents";
import { useEvent } from "../hooks/useEvents";
import { useEventTracking } from "../hooks/useEventTracking";
import { EventGallery, EventHero } from "../components/EventDetailMedia";
import {
  EventAbout, EventContactActions, EventIdentity, EventLocation, EventNotes, EventOrganizerSection,
  EventPrimaryActions, EventQuickInfo, EventRelated,
} from "../components/EventDetailSections";
import { eventDetailCopy } from "./eventDetail.copy";
import { eventImages, eventTicket, type EventDetail } from "./eventDetail.model";
import EventEditScreen from "./EventEditScreen";

export default function EventDetailScreen() {
  const { id, edit } = useLocalSearchParams<{ id: string | string[]; edit?: string }>();
  const eventId = Array.isArray(id) ? id[0] : id;
  return edit === "true" && eventId ? <EventEditScreen key={eventId} eventId={eventId} />
    : <EventDetailContent key={eventId} eventId={eventId ?? ""} />;
}

function EventDetailContent({ eventId }: { eventId: string }) {
  const query = useEvent(eventId);
  const event: EventDetail | undefined = query.data;
  const { token, setShowLoginModal, setPendingAction } = useAuth();
  const client = useQueryClient();
  const { trackView, attend, isAttendingLoading } = useEventTracking();
  const favorites = useFavorites();
  const { color, space } = useTheme();
  const { top } = useSafeAreaInsets();
  const bottomPadding = useFloatingTabBarScrollInset();
  const locale = communityLocale();
  const copy = eventDetailCopy[locale];
  const focused = useIsFocused();
  const dark = useColorScheme() === "dark";
  const tracked = useRef(false);
  const previousToken = useRef(token);

  useEffect(() => {
    if (!eventId || tracked.current) return;
    tracked.current = true;
    void trackView(eventId).catch(() => undefined);
  }, [eventId, trackView]);

  useEffect(() => {
    if (!eventId || token === previousToken.current) return;
    previousToken.current = token;
    void client.invalidateQueries({ queryKey: ["event", eventId] });
  }, [client, eventId, token]);

  const related = useQuery({
    queryKey: ["public-event-recommendations", eventId, event?.cityId, event?.category],
    queryFn: ({ signal }) => getRelatedPublicEvents(eventId, event?.cityId, event?.category, signal),
    enabled: Boolean(event && (event.cityId || event.category)), staleTime: 60_000, retry: false,
  });

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  async function submitAttendance() {
    try {
      await attend(eventId);
      await client.invalidateQueries({ queryKey: ["event", eventId] });
    } catch { Alert.alert(copy.failed); }
  }

  function attendEvent() {
    if (token) void submitAttendance();
    else {
      setPendingAction(() => () => { void submitAttendance(); });
      setShowLoginModal(true);
    }
  }

  function share() {
    if (!event) return;
    const url = "mobile://event/" + encodeURIComponent(eventId);
    void Share.share({ title: event.title, message: event.title + "\n" + url }).catch(() => Alert.alert(copy.failed));
  }

  const images = eventImages(event?.images);
  const ticket = event ? eventTicket(event) : undefined;
  const statusBar = focused && <StatusBar barStyle={event || dark ? "light-content" : "dark-content"} backgroundColor="transparent" />;
  if (!event || query.isError) {
    return <View style={{ flex: 1, backgroundColor: color.canvas, padding: space[16], paddingTop: top + space[8], gap: space[12] }}>
      {statusBar}
      <View style={{ alignSelf: "flex-start" }}><Button label={copy.back} variant="ghost" size="small" onPress={back} /></View>
      {eventId && query.isPending ? <ActivityIndicator color={color.action} accessibilityLabel={copy.loading} />
        : <><Text accessibilityLiveRegion="polite">{copy.unavailable}</Text>
          {query.isError && <Button label={copy.retry} size="small" variant="secondary" onPress={() => void query.refetch()} />}</>}
    </View>;
  }

  return <ScrollView style={{ flex: 1, backgroundColor: color.canvas }}
    contentContainerStyle={{ paddingBottom: bottomPadding }} showsVerticalScrollIndicator={false}>
    {statusBar}
    <EventHero image={images[0]} top={top} copy={copy} back={back} share={share}
      favorite={favorites.isFavorite(eventId)} onFavorite={() => void favorites.handleToggle(eventId)} />
    <View style={{ padding: space[16], gap: space[16] }}>
      <EventIdentity event={event} locale={locale} copy={copy} />
      <EventOrganizerSection event={event} copy={copy} />
      <EventQuickInfo event={event} locale={locale} copy={copy} />
      <EventPrimaryActions ticket={ticket} copy={copy} authenticated={Boolean(token)}
        attending={Boolean(token && event.userContext?.isAttending)} busy={isAttendingLoading} onAttend={attendEvent} />
      <EventAbout description={event.description} copy={copy} />
      <EventNotes items={event.goodToKnow} copy={copy} />
      <EventGallery images={images} copy={copy} />
      <EventContactActions event={event} ticket={ticket} copy={copy} />
      <EventLocation event={event} copy={copy} />
      <EventRelated events={related.data ?? []} copy={copy} toggle={favorites.handleToggle} isFavorite={favorites.isFavorite} />
    </View>
  </ScrollView>;
}
