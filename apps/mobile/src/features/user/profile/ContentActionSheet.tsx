import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { IconButton, Text, useTheme } from "../../../shared/ui/primitives";
import { useAuth } from "../../../shared/context/AuthContext";
import type { ContentType } from "../../../shared/ui/contentTypes";
import ContentActionItem from "./ContentActionItem";
import { profileCopy } from "./profile.copy";

export type ContentSheetProps = { visible: boolean; dismiss: () => void };
type Option = { type: ContentType; label: keyof ReturnType<typeof profileCopy>; href: Href };

export default function ContentActionSheet({ visible, dismiss, title, options }: ContentSheetProps & {
  title: string; options: readonly Option[];
}) {
  const { user, setShowLoginModal } = useAuth();
  const { color, space, radius } = useTheme();
  const { bottom, left, right } = useSafeAreaInsets();
  const copy = profileCopy();
  function open(href: Href) {
    Keyboard.dismiss();
    dismiss();
    if (user) router.push(href);
    else setShowLoginModal(true);
  }
  return <Modal visible={visible} onRequestClose={dismiss} transparent animationType="slide"
    statusBarTranslucent navigationBarTranslucent>
    <View style={{ flex: 1, justifyContent: "flex-end" }}>
      <Pressable accessible={false} onPress={dismiss}
        style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.44)" }]} />
      <View accessibilityViewIsModal onAccessibilityEscape={dismiss} style={{
        maxHeight: "85%", borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
        backgroundColor: color.surface, paddingTop: space[8], paddingBottom: bottom + space[12],
        paddingLeft: left + space[16], paddingRight: right + space[16],
      }}>
        <View style={{ alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: color.divider }} />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space[8] }}>
          <Text variant="headingMd" style={{ flex: 1 }}>{title}</Text>
          <IconButton accessibilityLabel={copy.close} onPress={dismiss}
            renderIcon={tint => <Ionicons name="close" size={22} color={tint} />} />
        </View>
        <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
          {options.map(option => <ContentActionItem key={option.type} type={option.type} label={copy[option.label]}
            onPress={() => open(option.href)} />)}
        </ScrollView>
      </View>
    </View>
  </Modal>;
}
