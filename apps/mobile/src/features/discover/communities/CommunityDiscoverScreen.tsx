import Animated from "react-native-reanimated";
import { useNavigationScroll } from "../../../shared/navigation/NavigationMotion";
import { ActivityIndicator, View } from "react-native";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import CommunityCard from "./CommunityCard";
import { communityDiscoverError, type CommunityFilters } from "./communityDiscover.api";
import { communityCopy, communityLocale } from "./communityDiscover.copy";
import { useCommunityDiscover } from "./useCommunityDiscover";

export function CommunityDiscoverResults({ filters, bottomPadding }: { filters: CommunityFilters; bottomPadding: number }) {
  const onNavigationScroll = useNavigationScroll();
  const theme = useTheme();
  const locale = communityLocale();
  const copy = communityCopy[locale];
  const query = useCommunityDiscover(filters);
  const activeFilters = Boolean(filters.cityId || filters.categoryId || filters.search);
  const error = query.isError ? communityDiscoverError(query.error) : undefined;
  const hardUnavailable = error === "unavailable";

  const status = (message: string, busy = false) => (
    <View style={{ alignItems: "center", gap: theme.space[12], paddingVertical: theme.space[16] }}>
      {busy && <ActivityIndicator color={theme.color.action} />}
      <Text accessibilityLiveRegion="polite" style={{ textAlign: "center" }}>{message}</Text>
    </View>
  );
  const errorLabel = error === "reconciling" ? copy.reconciling
    : hardUnavailable ? copy.unavailable
    : query.isFetchNextPageError ? copy.moreFailed : copy.failed;
  const retry = () => {
    if (query.isFetchNextPageError) void query.fetchNextPage({ cancelRefetch: false });
    else void query.refreshFromStart();
  };
  const errorState = (
    <View>
      {status(errorLabel)}
      {!hardUnavailable && <Button label={copy.retry} variant="secondary" onPress={retry} />}
    </View>
  );

  return (
    <Animated.FlatList onScroll={onNavigationScroll} scrollEventThrottle={16}
      data={hardUnavailable ? [] : query.items}
      keyExtractor={({ id }) => id}
      renderItem={({ item }) => <CommunityCard item={item} />}
      contentContainerStyle={{ paddingBottom: bottomPadding }}
      keyboardShouldPersistTaps="handled"
      refreshing={query.isRefetching}
      onRefresh={() => void query.refreshFromStart()}
      ListEmptyComponent={query.isPending
        ? status(copy.loading, true)
        : error ? errorState : status(activeFilters ? copy.filteredEmpty : copy.empty)}
      ListFooterComponent={query.items.length > 0 && !hardUnavailable ? (
        error ? errorState : query.hasNextPage ? (
          <Button
            label={copy.more}
            variant="secondary"
            disabled={query.isFetching && !query.isFetchingNextPage}
            loading={query.isFetchingNextPage}
            onPress={() => void query.fetchNextPage({ cancelRefetch: false })}
          />
        ) : null
      ) : null}
    />
  );
}
