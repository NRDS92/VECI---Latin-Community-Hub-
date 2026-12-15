import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text, useTheme } from "../../../shared/ui/primitives";
import { contentTypes, type ContentType } from "../../../shared/ui/contentTypes";

export default function ContentActionItem({ type, label, onPress }: { type: ContentType; label: string; onPress: () => void }) {
  const { color, radius, space } = useTheme();
  const content = contentTypes[type];
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({
    flexDirection: "row", alignItems: "center", gap: space[12], minHeight: 56,
    paddingHorizontal: space[8], paddingVertical: space[8], borderRadius: radius.md,
    backgroundColor: pressed ? color.canvas : color.surface,
  })}>
    <View style={{ width: 36, height: 36, borderRadius: radius.md, backgroundColor: content.background,
      alignItems: "center", justifyContent: "center" }}>
      <Ionicons name={content.icon} color={content.text} size={19} />
    </View>
    <Text variant="controlStrong" style={{ flex: 1 }}>{label}</Text>
    <Ionicons name="chevron-forward" color={color.muted} size={18} />
  </Pressable>;
}
