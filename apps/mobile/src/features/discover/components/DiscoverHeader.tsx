import { Ionicons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useState, type ComponentProps, type ReactNode } from "react";
import { FlatList, Keyboard, Modal, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { contentTypes } from "../../../shared/ui/contentTypes";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, IconButton, Text, useTheme } from "../../../shared/ui/primitives";
import { fontStyle, useTypographyStatus } from "../../../shared/ui/primitives/typography";
import { discoveryTabs, type DiscoveryCopy } from "../discover.copy";
import type { DateFilter, DiscoveryFilters } from "../discover.filters";
import type { DiscoverType, SearchSuggestion } from "../types/discover.types";
import { styles } from "../styles/discover.styles";
import { getWeekend } from "../utils/date.utils";
import DatePickerModal from "./DatePickerModal";

type Icon = ComponentProps<typeof Ionicons>["name"];
type Option = { value: string; label: string };
const icons: Record<DiscoverType, Icon> = {
  all: "grid-outline", events: contentTypes.event.icon, businesses: contentTypes.business.icon,
  freelancers: contentTypes.professional.icon, communities: contentTypes.community.icon,
};

type Props = {
  copy: DiscoveryCopy;
  filters: DiscoveryFilters;
  city?: string;
  cities: Option[];
  cityLabel: string;
  onCity: (value?: string) => void;
  search: string;
  onSearch: (value: string) => void;
  suggestions?: SearchSuggestion[];
  onSuggestion: (value: string) => void;
  onTab: (tab: DiscoverType) => void;
  categories: Option[];
  onCategory: (value?: string) => void;
  onDate: (value?: DateFilter) => void;
  onReset: () => void;
};

function FilterSheet({ title, close, onClose, children }: {
  title: string; close: string; onClose: () => void; children: ReactNode;
}) {
  const { color, space } = useTheme();
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: color.canvas, padding: space[16], gap: space[12] }} accessibilityViewIsModal>
        <Text variant="headingMd">{title}</Text>
        {children}
        <Button label={close} variant="secondary" onPress={onClose} />
      </SafeAreaView>
    </Modal>
  );
}

function OptionList({ options, selected, onSelect, empty }: {
  options: Option[]; selected?: string; onSelect: (value: string) => void; empty?: string;
}) {
  const { color, radius, space } = useTheme();
  return (
    <FlatList
      data={options}
      keyExtractor={({ value }) => value}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: space[4] }}
      ListEmptyComponent={empty ? <Text>{empty}</Text> : null}
      renderItem={({ item }) => {
        const active = item.value === (selected ?? "");
        return (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => onSelect(item.value)}
            style={({ pressed }) => ({
              minHeight: 48, justifyContent: "center", paddingHorizontal: space[12], borderRadius: radius.md,
              backgroundColor: pressed || active ? color.subtlePressed : color.surface,
            })}
          >
            <Text variant="control">{item.label}</Text>
          </Pressable>
        );
      }}
    />
  );
}

export default function DiscoverHeader({
  copy, filters, city, cities, cityLabel, onCity, search, onSearch, suggestions, onSuggestion,
  onTab, categories, onCategory, onDate, onReset,
}: Props) {
  const { color, radius, space, typography } = useTheme();
  const typographyStatus = useTypographyStatus();
  const [sheet, setSheet] = useState<"city" | "date" | "category" | "custom">();
  const [citySearch, setCitySearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const closeSheet = () => setSheet(undefined);
  const openSheet = (next: typeof sheet) => {
    Keyboard.dismiss();
    setCitySearch("");
    setSheet(next);
  };
  const control = typography.control;
  const inputStyle = {
    flex: 1, color: color.text, fontSize: control.size, minHeight: 44, paddingVertical: 0,
    ...fontStyle(control.family, control.weight, typographyStatus),
  };
  const icon = (name: Icon) => function renderIcon(tint: string) { return <Ionicons name={name} size={20} color={tint} />; };

  return (
    <View>
      <View style={{
        backgroundColor: color.surface, borderRadius: radius.lg, borderColor: color.interactiveBorder,
        borderWidth: StyleSheet.hairlineWidth, padding: space[8], gap: space[8],
      }}>
        <View accessibilityRole="tablist" style={[styles.row, { gap: space[4] }]}>
          {discoveryTabs.map(tab => {
            const selected = filters.tab === tab;
            const tint = selected ? color.onAction : color.text;
            return (
              <Pressable
                key={tab} accessibilityRole="tab" accessibilityLabel={copy.tabs[tab]}
                accessibilityState={{ selected }}
                onPress={() => { Keyboard.dismiss(); onTab(tab); }}
                style={({ pressed }) => [
                  styles.tab, { borderRadius: radius.md, paddingHorizontal: space[4], gap: space[4],
                    backgroundColor: selected ? color.action : pressed ? color.subtlePressed : "transparent" },
                ]}
              >
                <Ionicons name={icons[tab]} size={20} color={tint} />
                <Text variant="metadata" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: tint, textAlign: "center" }}>
                  {copy.tabs[tab]}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: color.divider }} />
        <View style={[styles.row, { gap: space[8], paddingHorizontal: space[8] }]}>
          <Ionicons name="search-outline" size={20} color={color.muted} />
          <TextInput
            accessibilityLabel={copy.search} placeholder={copy.search} placeholderTextColor={color.muted}
            value={search} onChangeText={onSearch} onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)} returnKeyType="search" maxLength={120} style={inputStyle}
          />
        </View>
        <View style={[styles.row, { gap: space[4] }]}>
          <Pressable
            accessibilityRole="button" accessibilityLabel={`${copy.city}, ${cityLabel}`}
            onPress={() => openSheet("city")}
            style={({ pressed }) => [styles.row, styles.city, {
              gap: space[4], paddingHorizontal: space[8], borderRadius: radius.md,
              backgroundColor: pressed ? color.subtlePressed : color.subtleHover,
            }]}
          >
            <Ionicons name="location-outline" color={color.action} size={20} />
            <Text variant="control" numberOfLines={1} style={{ flex: 1 }}>{cityLabel}</Text>
            <Ionicons name="chevron-down" color={color.text} size={15} />
          </Pressable>
          {filters.tab === "events" && (
            <IconButton
              accessibilityLabel={filters.date ? `${copy.date}, ${copy[filters.date.kind]}` : copy.date}
              checked={Boolean(filters.date)} renderIcon={icon("calendar-outline")} onPress={() => openSheet("date")}
            />
          )}
          <IconButton
            accessibilityLabel={copy.filters} checked={Boolean(filters.category)}
            renderIcon={icon("options-outline")} onPress={() => openSheet("category")}
          />
          <IconButton accessibilityLabel={copy.reset} variant="secondary" renderIcon={icon("refresh-outline")}
            onPress={() => { Keyboard.dismiss(); onReset(); }} />
        </View>

      </View>
      {searchFocused && search.length > 2 && suggestions?.length ? (
        <View style={{ backgroundColor: color.surface, borderRadius: radius.md, marginTop: space[4], borderWidth: StyleSheet.hairlineWidth, borderColor: color.divider }}>
          {suggestions.map(item => (
            <Pressable key={`${item.type}-${item.id}`} accessibilityRole="button"
              onPress={() => { onSuggestion(item.label); Keyboard.dismiss(); }}
              style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: space[8] }}
            >
              <Text numberOfLines={1}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {sheet === "city" && (
        <FilterSheet title={copy.city} close={copy.close} onClose={closeSheet}>
          <TextInput
            accessibilityLabel={copy.searchCities} placeholder={copy.searchCities} placeholderTextColor={color.muted}
            value={citySearch} onChangeText={setCitySearch}
            style={[inputStyle, { flex: 0, paddingHorizontal: space[12], backgroundColor: color.surface, borderRadius: radius.md }]}
          />
          <OptionList
            selected={city} empty={copy.noCities}
            options={(citySearch ? cities : [{ value: "", label: copy.anyCity }, ...cities]).filter(
              item => item.label.toLowerCase().includes(citySearch.trim().toLowerCase()) ||
                item.value.toLowerCase().includes(citySearch.trim().toLowerCase())
            )}
            onSelect={value => { onCity(value || undefined); closeSheet(); }}
          />
        </FilterSheet>
      )}
      {sheet === "category" && (
        <FilterSheet title={copy.filters} close={copy.close} onClose={closeSheet}>
          <OptionList selected={filters.category} options={[{ value: "", label: copy.anyCategory }, ...categories]}
            onSelect={value => { onCategory(value || undefined); closeSheet(); }} />
        </FilterSheet>
      )}
      {sheet === "date" && (
        <FilterSheet title={copy.date} close={copy.close} onClose={closeSheet}>
          <OptionList
            selected={filters.date?.kind} options={[
              { value: "", label: copy.anyDate }, { value: "today", label: copy.today },
              { value: "weekend", label: copy.weekend }, { value: "custom", label: copy.custom },
            ]}
            onSelect={value => {
              if (value === "custom") {
                if (Platform.OS === "android") {
                  closeSheet();
                  DateTimePickerAndroid.open({
                    value: filters.date?.kind === "custom" ? new Date(filters.date.value) : new Date(),
                    mode: "date",
                    onChange: (event, date) => {
                      if (event.type === "set" && date) onDate({ kind: "custom", value: date.toISOString() });
                    },
                  });
                } else {
                  setSheet("custom");
                }
                return;
              }
              onDate(value === "today" ? { kind: "today", value: "today" }
                : value === "weekend" ? { kind: "weekend", value: getWeekend() } : undefined);
              closeSheet();
            }}
          />
        </FilterSheet>
      )}
      {sheet === "custom" && (
        <DatePickerModal visible onClose={closeSheet} title={copy.custom} confirm={copy.confirm} cancel={copy.close}
          onSelect={value => onDate({ kind: "custom", value })} />
      )}
    </View>
  );
}
