import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text, useTheme } from "../../shared/ui/primitives";
import { communityDetailCopy } from "./community-detail.copy";

const tabs = [
  { id: "wall", icon: "chatbubbles-outline" },
  { id: "about", icon: "information-circle-outline" },
  { id: "events", icon: "calendar-outline" },
] as const;
export type CommunityTab = (typeof tabs)[number]["id"];

export default function CommunityTabs({ active, select }: { active: CommunityTab; select: (tab: CommunityTab) => void }) {
  const theme = useTheme();
  const copy = communityDetailCopy();
  return <View accessibilityRole="tablist" style={{ flexDirection: "row", gap: theme.space[4],
    borderRadius: theme.radius.lg, backgroundColor: theme.color.surface, padding: theme.space[4] }}>
    {tabs.map(({ id, icon }) => {
      const selected = id === active;
      const colors = theme.component.button[selected ? "primary" : "ghost"];
      return <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected }} onPress={() => select(id)}
        style={{ flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", gap: theme.space[4],
          borderRadius: theme.radius.md, backgroundColor: colors.fill }}>
        <Ionicons name={icon} size={19} color={colors.text} />
        <Text variant="metadata" style={{ color: colors.text }}>{copy[id]}</Text>
      </Pressable>;
    })}
  </View>;
}
