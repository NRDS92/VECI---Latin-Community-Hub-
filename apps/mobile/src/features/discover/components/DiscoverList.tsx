import Animated from "react-native-reanimated";
import { useNavigationScroll } from "../../../shared/navigation/NavigationMotion";
import React, { useCallback } from "react";
import {
  ActivityIndicator,
  ListRenderItem,
} from "react-native";

import EventCard from "../../events/components/EventCard";
import BusinessCard from "../../business/components/BusinnessCard";
import ProfessionalCard from "../../freelancer/components/ProfessionalCard";
import CommunityCard from "../communities/CommunityCard";
import AdCard from "./AdCard";

import { type DiscoveryListItem, getFeedItemKey } from "../types/discover.types";

type Props = {
  items: DiscoveryListItem[];
  handleToggle: (id: string) => void;
  isFavorite: (id: string) => boolean;
  favorites: string[];
  fetchNextPage: () => void;
  hasNextPage?: boolean;
  loadingMore: boolean;
  refreshing: boolean;
  refetch: () => void;
  empty?: React.ReactElement;
  bottomPadding?: number;
  footer?: React.ReactElement;
};

function DiscoverList({
  items,
  handleToggle,
  isFavorite,
  favorites,
  fetchNextPage,
  hasNextPage,
  loadingMore,
  refreshing,
  refetch,
  empty,
  bottomPadding = 0,
  footer,
}: Props) {
  const onNavigationScroll = useNavigationScroll();
  // ✅ RENDER ITEM (TIPADO CORRECTO)
  const renderItem: ListRenderItem<DiscoveryListItem> = useCallback(
    ({ item }) => {
      if (item.type === "ad") {
        return <AdCard item={item} />;
      }

      if (item.type === "business") {
        return <BusinessCard item={item} labelMode="type" />;
      }

      if (item.type === "freelancer") return <ProfessionalCard item={item} labelMode="type" />;
      if (item.type === "community") return <CommunityCard item={item} />;

      return (
        <EventCard
          labelMode="type"
          item={item}
          onToggle={handleToggle}
          isFavorite={isFavorite(item._id)}
        />
      );
    },
    [handleToggle, isFavorite]
  );

  return (
    <Animated.FlatList onScroll={onNavigationScroll} scrollEventThrottle={16}
      data={items}
      keyExtractor={getFeedItemKey}
      renderItem={renderItem}
      ListEmptyComponent={empty}
      contentContainerStyle={{ paddingBottom: bottomPadding }}

      // 🔥 FAVORITES RE-RENDER
      extraData={favorites}

      // 🔥 PAGINATION
      onEndReached={() => {
        if (hasNextPage && !loadingMore) {
          fetchNextPage();
        }
      }}
      onEndReachedThreshold={0.5}

      // 🔥 REFRESH
      refreshing={refreshing}
      onRefresh={refetch}

      // 🔥 UX
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}

      // 🔥 PERFORMANCE
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={5}

      // ❌ IMPORTANTE: evita bugs con overlays (ads incluidos)
      removeClippedSubviews={false}

      // 🔥 LOADING FOOTER
      ListFooterComponent={
        loadingMore ? <ActivityIndicator /> : footer
      }
    />
  );
}

export default React.memo(DiscoverList);
