import { useEffect, useState } from "react";
import { ActivityIndicator, StatusBar, useColorScheme, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused } from "@react-navigation/native";
import { router } from "expo-router";
import { useFloatingTabBarScrollInset } from "../../shared/navigation/FloatingTabBar";
import { Button, Text, useTheme } from "../../shared/ui/primitives";
import { germanyCities } from "../../shared/data/germanCities";
import { useUserProfile } from "../user/hooks/useUserProfile";
import DiscoverHeader from "./components/DiscoverHeader";
import DiscoverList from "./components/DiscoverList";
import { useCommunityDiscover } from "./communities/useCommunityDiscover";
import { canIncludeCommunities, mergeDiscoveryCards } from "./discover.mixed";
import { CommunityDiscoverResults } from "./communities/CommunityDiscoverScreen";
import { communityCategoryLabels, communityCityOptions, communityCopy, communityLocale } from "./communities/communityDiscover.copy";
import { discoveryCategoryLabel, discoveryCopy } from "./discover.copy";
import {
  communityCityFor, communityDiscoveryFilters, discoveryDate, discoveryFeedType, switchDiscoveryTab, type DiscoveryFilters,
} from "./discover.filters";
import { useCategories } from "./hoooks/useCategories";
import { useDiscover } from "./hoooks/useDiscover";
import { useFavorites } from "./hoooks/useFavorites";
import { useSearchSuggestions } from "./hoooks/useSearchSuggestions";
import type { DiscoverType } from "./types/discover.types";

export default function DiscoverScreen({ initialTab = "all", initialCity, initialCategory, standalone = false }: {
  initialTab?: DiscoverType;
  initialCity?: string | null;
  initialCategory?: string;
  standalone?: boolean;
}) {
  const { handleToggle, isFavorite, favorites } = useFavorites();
  const { data: user } = useUserProfile();
  const { color, space } = useTheme();
  const focused = useIsFocused();
  const { bottom } = useSafeAreaInsets();
  const tabScrollInset = useFloatingTabBarScrollInset();
  const dark = useColorScheme() === "dark";
  const locale = communityLocale();
  const copy = discoveryCopy[locale];
  const defaultCity = standalone ? undefined : user?.location?.city || "Cologne";

  const [filters, setFilters] = useState<DiscoveryFilters>({ tab: initialTab, category: initialCategory });
  const [citySelection, setCitySelection] = useState<string | null | undefined>(initialCity);
  const city = citySelection === null ? undefined : citySelection ?? defaultCity;
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  const feedType = discoveryFeedType(filters.tab);
  const community = !feedType;
  const { data: suggestions } = useSearchSuggestions(searchInput, feedType ?? "all", !community);
  const { data: categoryData } = useCategories(feedType ?? "all", !community);
  const discover = useDiscover({
    city, category: filters.category, type: feedType, search, date: discoveryDate(filters), enabled: !community,
  });

  const includeCommunities = canIncludeCommunities(filters.tab, city, filters.category);
  const communityFeed = useCommunityDiscover(communityDiscoveryFilters(city, filters.category, search), includeCommunities);
  const communityStatus = communityCopy[locale];
  const items = mergeDiscoveryCards(discover.items, includeCommunities ? communityFeed.items : []);
  const loading = discover.loading || (includeCommunities && communityFeed.isLoading);
  const loadingMore = discover.loadingMore || (includeCommunities && communityFeed.isFetchingNextPage);
  const communityFailed = includeCommunities && communityFeed.isError;
  const moreCommunities = includeCommunities && communityFeed.hasNextPage && !communityFeed.isError;

  function nextPage() {
    if (discover.hasNextPage && !discover.loadingMore && !discover.refreshing) void discover.fetchNextPage();
    if (moreCommunities && !communityFeed.isFetching) void communityFeed.fetchNextPage({ cancelRefetch: false });
  }

  function refresh() {
    void discover.refetch();
    if (includeCommunities) void communityFeed.refreshFromStart();
  }

  const cityOptions = community
    ? communityCityOptions.map(({ label }) => ({ value: label.en, label: label[locale] }))
    : germanyCities.map(({ name }) => ({ value: name, label: communityCityFor(name)?.label[locale] ?? name }));
  const communityCategories = Object.entries(communityCategoryLabels)
    .map(([value, labels]) => ({ value, label: labels[locale] }));
  const mainCategories = (categoryData ?? []).map(({ name }) => ({ value: name, label: discoveryCategoryLabel(name, locale) }));
  const categories = community ? communityCategories : filters.tab === "all"
    ? [...new Map([...communityCategories, ...mainCategories].map(option => [option.value, option])).values()]
    : mainCategories;
  const cityLabel = communityCityFor(city)?.label[locale] ?? city ?? copy.anyCity;

  function reset() {
    setFilters({ tab: filters.tab });
    setCitySelection(undefined);
    setSearchInput("");
    setSearch("");
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.canvas, paddingHorizontal: space[8], gap: space[8], paddingBottom: standalone ? bottom : 0 }} edges={["top"]}>
      {focused && <StatusBar barStyle={dark ? "light-content" : "dark-content"} backgroundColor={color.canvas} />}
      {standalone && <View style={{ alignItems: "flex-start" }}>
        <Button label={communityCopy[locale].back} size="small" variant="ghost"
          onPress={() => router.canGoBack() ? router.back() : router.replace("/")} />
      </View>}
      <DiscoverHeader
        copy={copy} filters={filters} city={city} cityLabel={cityLabel} cities={cityOptions}
        onCity={value => setCitySelection(value ?? null)}
        search={searchInput} onSearch={setSearchInput} suggestions={suggestions}
        onSuggestion={value => { setSearchInput(value); setSearch(value); }}
        onTab={tab => setFilters(current => switchDiscoveryTab(current, tab))}
        categories={categories}
        onCategory={category => setFilters(current => ({ ...current, category }))}
        onDate={date => setFilters(current => ({ ...current, date }))}
        onReset={reset}
      />
      {community ? (
        city && !communityCityFor(city)
          ? <Text style={{ padding: space[12] }}>{copy.unavailableCity}</Text>
          : <CommunityDiscoverResults filters={communityDiscoveryFilters(city, filters.category, search)} bottomPadding={standalone ? space[12] : tabScrollInset} />
      ) : (
        <DiscoverList
          key={feedType}
          items={items}
          handleToggle={handleToggle}
          isFavorite={isFavorite}
          fetchNextPage={nextPage}
          hasNextPage={discover.hasNextPage || moreCommunities}
          loadingMore={loadingMore}
          refreshing={discover.refreshing || (includeCommunities && communityFeed.isRefetching)}
          refetch={refresh}
          footer={communityFailed ? (
            <View style={{ alignItems: "center", gap: space[8], padding: space[12] }}>
              <Text>{communityStatus.failed}</Text>
              <Button label={communityStatus.retry} variant="secondary" onPress={refresh} />
            </View>
          ) : undefined}
          favorites={favorites}
          bottomPadding={standalone ? space[12] : tabScrollInset}
          empty={(
            <View style={{ alignItems: "center", gap: space[8], padding: space[16] }}>
              {loading && <ActivityIndicator color={color.action} accessibilityLabel={copy.loading} />}
              <Text accessibilityLiveRegion="polite">
                {loading ? copy.loading : discover.error ? copy.failed : communityFailed ? null : copy.empty}
              </Text>
              {discover.error && <Button label={copy.retry} variant="secondary" onPress={refresh} />}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}
