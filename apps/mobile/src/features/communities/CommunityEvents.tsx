import { View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Button, Text, useTheme } from "../../shared/ui/primitives";
import EventCard from "../events/components/EventCard";
import { getAvailableEventOrganizers } from "../events/api/events.api";
import { useFavorites } from "../discover/hoooks/useFavorites";
import { getPublicCommunityEvents } from "./communities.api";
import { communityDetailCopy } from "./community-detail.copy";
import { splitCommunityEvents } from "./community-detail.model";

export default function CommunityEvents({ id, manager, session }: { id: string; manager: boolean; session: string }) {
  const { space } = useTheme();
  const copy = communityDetailCopy();
  const favorites = useFavorites();
  const events = useQuery({ queryKey: ["community-profile-events", id], staleTime: 60_000,
    queryFn: () => getPublicCommunityEvents(id), retry: false });
  const organizers = useQuery({ queryKey: ["community-event-organizers", session], enabled: manager, gcTime: 0,
    staleTime: 60_000, queryFn: getAvailableEventOrganizers, retry: false });
  const authorized = manager && organizers.data?.some(item => item.id === id && item.type === "community");
  const { current, previous } = splitCommunityEvents(events.data ?? [], Date.now());
  const sections = [
    { title: copy.upcoming, empty: copy.noUpcoming, items: current },
    { title: copy.previous, empty: copy.noPrevious, items: previous },
  ];
  return <View style={{ gap: space[12] }}>
    {authorized && <Button label={copy.createEvent} size="small" onPress={() => router.push({
      pathname: "/(tabs)/create-event", params: { communityId: id },
    })} />}
    {manager && organizers.isError && <Button label={copy.retry} variant="ghost" size="small"
      onPress={() => void organizers.refetch()} />}
    {events.isPending ? <Text accessibilityLiveRegion="polite">{copy.loading}</Text> : events.isError
      ? <View style={{ gap: space[8] }}><Text>{copy.failed}</Text>
        <Button label={copy.retry} variant="secondary" size="small" onPress={() => void events.refetch()} />
      </View> : sections.map(section => <View key={section.title} style={{ gap: space[8] }}>
        <Text variant="headingSm">{section.title}</Text>
        {section.items.length ? section.items.map(event => <EventCard key={event.id} labelMode="type" showSchedule
          item={{ ...event, _id: event.id, createdBy: event.organizer }}
          isFavorite={favorites.isFavorite(event.id)} onToggle={favorites.handleToggle} />)
          : <Text variant="metadata">{section.empty}</Text>}
      </View>)}
  </View>;
}
