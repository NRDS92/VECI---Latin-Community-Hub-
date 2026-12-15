import { useCallback, useState } from "react";
import { AppState, Pressable, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import type { PublicBusiness } from "@ndrs92/contracts";
import { Badge, Text, useTheme } from "../../../shared/ui/primitives";
import { communityLocale } from "../../discover/communities/communityDiscover.copy";
import { EventSection } from "../../events/components/EventDetailSections";
import { businessCopy } from "../businessDetail.copy";
import { businessClock, businessTimeZone, formatBusinessTime, openingIntervals, openingState, orderedWeekdays } from "../businessHours";

export default function BusinessOpeningHours({ hours, country }: {
  hours: PublicBusiness["profile"]["openingHours"]; country?: string;
}) {
  const { color, component, radius, space } = useTheme();
  const copy = businessCopy();
  const locale = communityLocale();
  const zone = businessTimeZone(country);
  const [now, setNow] = useState(Date.now);
  const [expanded, setExpanded] = useState(false);
  useFocusEffect(useCallback(() => {
    if (!hours || !zone) return;
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 30_000);
    const subscription = AppState.addEventListener("change", state => { if (state === "active") update(); });
    return () => { clearInterval(timer); subscription.remove(); };
  }, [hours, zone]));

  if (!hours) return null;
  const clock = zone ? businessClock(new Date(now), zone) : undefined;
  const today = clock?.day ?? -1;
  const status = clock && openingState(hours, today, clock.time);
  const tone = status ? status.open ? "success" : "error" : "neutral";
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
  return <EventSection title={copy.hours}>
    {today < 0 && <Text variant="metadata">{copy.statusUnknown}</Text>}
    {orderedWeekdays(today, expanded ? 7 : 3).map(({ day, index }) => {
      const row = openingIntervals(hours[day]);
      const current = index === today;
      const label = weekday.format(new Date(Date.UTC(2024, 0, index + 1)));
      return <View key={day} style={{
        flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: space[8],
        backgroundColor: current ? color.surface : undefined, borderRadius: radius.md,
        paddingHorizontal: space[12], paddingVertical: space[8],
      }}>
        <View style={{ flexShrink: 1, gap: space[4] }}>
          <Text variant={current ? "controlStrong" : "body"}
            style={current ? { color: component.badge.text[tone] } : undefined}>{label}</Text>
          {current && <Badge size="sm" tone={tone} label={status ? status.open ? copy.open : copy.closed : copy.statusUnknown} />}
        </View>
        <Text style={{ flexShrink: 1, textAlign: "right" }}>
          {row === undefined ? copy.unknown : !row.length ? copy.closed : row.map(({ start, end }) =>
            formatBusinessTime(start, locale) + "–" + formatBusinessTime(end, locale) + (end >= 1440 ? " (+1)" : "")).join("\n")}
        </Text>
      </View>;
    })}
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(value => !value)}
      style={{ alignSelf: "center", minHeight: 44, paddingHorizontal: space[12], flexDirection: "row",
        alignItems: "center", gap: space[4] }}>
      <Text variant="controlStrong" style={{ color: color.action }}>{expanded ? copy.lessHours : copy.moreHours}</Text>
      <Ionicons name={expanded ? "chevron-up" : "chevron-down"} color={color.action} size={16} />
    </Pressable>
  </EventSection>;
}
