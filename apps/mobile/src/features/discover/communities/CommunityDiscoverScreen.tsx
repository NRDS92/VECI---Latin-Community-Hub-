import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Modal, Pressable, ScrollView, StatusBar, TextInput, useColorScheme, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import {
  CommunityDiscoverCategorySchema,
  CommunityDiscoverScopeKindSchema,
  normalizeCommunityDiscoverSearch,
  type PublicCommunityDiscoverP7Card,
} from "@ndrs92/contracts";
import { Badge, Button, Text, useTheme } from "../../../shared/ui/primitives";
import { fontStyle, useTypographyStatus } from "../../../shared/ui/primitives/typography";
import { communityDiscoverError, type CommunityFilters } from "./communityDiscover.api";
import {
  communityCategoryLabels, communityCityOptions, communityCopy, communityLocale, communityScopeLabels,
} from "./communityDiscover.copy";
import { communityDiscoverPath, communityDisplayLocation, useCommunityDiscover } from "./useCommunityDiscover";

type Copy = (typeof communityCopy)[keyof typeof communityCopy];
type Option<T> = { value: T; label: string };

function FilterPicker<T extends string>({
  title, any, value, options, onChange, close,
}: {
  title: string; any: string; value?: T; options: Option<T>[];
  onChange: (value: T | undefined) => void; close: string;
}) {
  const [visible, setVisible] = useState(false);
  const theme = useTheme();
  const currentLabel = options.find((option) => option.value === value)?.label ?? any;
  const choose = (next: T | undefined) => {
    onChange(next);
    setVisible(false);
  };

  return (
    <>
      <Button
        label={currentLabel}
        accessibilityLabel={`${title}, ${currentLabel}`}
        variant="secondary"
        size="small"
        onPress={() => setVisible(true)}
      />
      <Modal visible={visible} animationType="slide" onRequestClose={() => setVisible(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.color.canvas, padding: theme.space[16], gap: theme.space[12] }} accessibilityViewIsModal>
          <Text variant="headingMd">{title}</Text>
          <ScrollView contentContainerStyle={{ gap: theme.space[8] }} keyboardShouldPersistTaps="handled">
            {[{ value: undefined, label: any }, ...options].map((option) => (
              <Pressable
                key={option.value ?? ""}
                accessibilityRole="radio"
                accessibilityState={{ checked: value === option.value }}
                onPress={() => choose(option.value)}
                style={({ pressed }) => ({
                  justifyContent: "center",
                  minHeight: 48,
                  padding: theme.space[12],
                  borderRadius: theme.radius.md,
                  borderWidth: 1,
                  borderColor: value === option.value ? theme.color.focus : theme.color.interactiveBorder,
                  backgroundColor: pressed || value === option.value ? theme.color.subtlePressed : theme.color.surface,
                })}
              >
                <Text variant="control">{option.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Button label={close} variant="secondary" onPress={() => setVisible(false)} />
        </SafeAreaView>
      </Modal>
    </>
  );
}

function CommunityCard({ item, locale, copy }: {
  item: PublicCommunityDiscoverP7Card; locale: ReturnType<typeof communityLocale>; copy: Copy;
}) {
  const theme = useTheme();
  const location = communityDisplayLocation(item);
  return (
    <View style={{
      padding: theme.space[16], gap: theme.space[8],
      borderRadius: theme.radius.lg, backgroundColor: theme.color.surface,
      borderWidth: 1, borderColor: theme.color.interactiveBorder,
    }}>
      <Text variant="headingSm">{item.name}</Text>
      {location && <Text variant="metadata">{location}</Text>}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: theme.space[8] }}>
        {item.categoryId && <Badge label={communityCategoryLabels[item.categoryId][locale]} />}
        {item.geographicScope && <Badge label={communityScopeLabels[item.geographicScope.kind][locale]} />}
      </View>
      {item.summary && <Text>{item.summary}</Text>}
      <Button
        label={copy.open}
        accessibilityLabel={`${copy.open}, ${item.name}`}
        variant="secondary"
        onPress={() => router.push(communityDiscoverPath(item.slug))}
      />
    </View>
  );
}

export function CommunityDiscoverEntry() {
  const query = useCommunityDiscover();
  if (query.isPending || (query.isError && communityDiscoverError(query.error) === "unavailable")) return null;
  return (
    <Button
      label={communityCopy[communityLocale()].title}
      size="small"
      variant="secondary"
      onPress={() => router.push("/communities-discover")}
    />
  );
}

export default function CommunityDiscoverScreen() {
  const focused = useIsFocused();
  const dark = useColorScheme() === "dark";
  const [filters, setFilters] = useState<CommunityFilters>({});
  const [draft, setDraft] = useState("");
  const theme = useTheme();
  const typographyStatus = useTypographyStatus();
  const locale = communityLocale();
  const copy = communityCopy[locale];
  const query = useCommunityDiscover(filters);
  const activeFilters = Boolean(filters.cityId || filters.categoryId || filters.scopeKind || filters.search);
  const error = query.isError ? communityDiscoverError(query.error) : undefined;
  const hardUnavailable = error === "unavailable";

  useEffect(() => {
    const timeout = setTimeout(() => {
      const search = normalizeCommunityDiscoverSearch(draft) ? draft.trim() : undefined;
      setFilters((current) => ({ ...current, search }));
    }, 350);
    return () => clearTimeout(timeout);
  }, [draft]);

  function clearFilters() {
    setDraft("");
    setFilters({});
  }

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
  const control = theme.typography.control;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.color.canvas }}>
      {focused && <StatusBar barStyle={dark ? "light-content" : "dark-content"} backgroundColor={theme.color.canvas} />}
      <View style={{ alignItems: "flex-start", gap: theme.space[8], paddingHorizontal: theme.space[16] }}>
        <Button
          label={copy.back}
          variant="ghost"
          size="small"
          onPress={() => router.canGoBack() ? router.back() : router.replace("/")}
        />
        <Text variant="headingLg">{copy.title}</Text>
      </View>
      <FlatList
        data={hardUnavailable ? [] : query.items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <CommunityCard item={item} locale={locale} copy={copy} />}
        contentContainerStyle={{ padding: theme.space[16], gap: theme.space[12] }}
        keyboardShouldPersistTaps="handled"
        refreshing={query.isRefetching}
        onRefresh={() => void query.refreshFromStart()}
        ListHeaderComponent={hardUnavailable ? null : (
          <View style={{ gap: theme.space[12] }}>
            <TextInput
              accessibilityLabel={copy.search}
              placeholder={copy.search}
              placeholderTextColor={theme.color.muted}
              value={draft}
              onChangeText={setDraft}
              maxLength={120}
              returnKeyType="search"
              style={{
                minHeight: 48, padding: theme.space[12], borderRadius: theme.radius.md,
                borderWidth: 1, borderColor: theme.color.interactiveBorder, color: theme.color.text,
                backgroundColor: theme.color.surface, fontSize: control.size, lineHeight: control.lineHeight,
                ...fontStyle(control.family, control.weight, typographyStatus),
              }}
            />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: theme.space[8] }}>
              <FilterPicker
                title={copy.city} any={copy.anyCity} value={filters.cityId} close={copy.close}
                options={communityCityOptions.map(({ value, label }) => ({ value, label: label[locale] }))}
                onChange={(cityId) => setFilters((current) => ({ ...current, cityId }))}
              />
              <FilterPicker
                title={copy.category} any={copy.anyCategory} value={filters.categoryId} close={copy.close}
                options={CommunityDiscoverCategorySchema.options.map((value) => ({ value, label: communityCategoryLabels[value][locale] }))}
                onChange={(categoryId) => setFilters((current) => ({ ...current, categoryId }))}
              />
              <FilterPicker
                title={copy.scope} any={copy.anyScope} value={filters.scopeKind} close={copy.close}
                options={CommunityDiscoverScopeKindSchema.options.map((value) => ({ value, label: communityScopeLabels[value][locale] }))}
                onChange={(scopeKind) => setFilters((current) => ({ ...current, scopeKind }))}
              />
            </View>
            {(activeFilters || draft.length > 0) && <Button label={copy.clear} variant="ghost" onPress={clearFilters} />}
          </View>
        )}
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
    </SafeAreaView>
  );
}
