import type { BottomTabBarProps, BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";
import { PlatformPressable } from "@react-navigation/elements";
import { useLinkBuilder } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { Keyboard, Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useDerivedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { Text, useTheme } from "../ui/primitives";
import { tabBarActions } from "./tabBarActions";
import { useNavigationMotion } from "./NavigationMotion";
import { minimumCapsuleScale, tabTouchWidth } from "./navigationScroll";

export const createTabRoute = "create-event";

type Route = BottomTabBarProps["state"]["routes"][number];

function FloatingTabItem({ options, route, focused, onPress, onLongPress, href, scale, height }: {
  options: BottomTabNavigationOptions;
  route: Route;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  href?: string;
  scale: SharedValue<number>;
  height: number;
}) {
  const { color, radius, space, typography } = useTheme();
  const badge = options.tabBarBadge;
  const badgeStyle = StyleSheet.flatten(options.tabBarBadgeStyle);
  const label = options.tabBarAccessibilityLabel ?? options.title ?? route.name;
  const capsule = useAnimatedStyle(() => ({
    opacity: withTiming(focused ? 1 : 0, { duration: 160, reduceMotion: ReduceMotion.System }),
    transform: [{ scale: withTiming(focused ? 1 : 0.9, { duration: 160, reduceMotion: ReduceMotion.System }) }],
  }), [focused]);

  const iconMotion = useAnimatedStyle(() => ({
    transform: [{ translateY: height * (1 - scale.value) / 2 }, { scale: scale.value }],
  }));

  return (
    <PlatformPressable
      href={href}
      accessibilityRole={route.name === createTabRoute ? "button" : "tab"}
      accessibilityState={route.name === createTabRoute ? undefined : { selected: focused }}
      accessibilityLabel={badge == null ? label : `${label}, ${badge}`}
      testID={options.tabBarButtonTestID}
      onPress={onPress}
      onLongPress={onLongPress}
      pressColor="transparent"
      style={styles.item}
    >
      <Animated.View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[styles.iconFrame, iconMotion]}
      >
        <Animated.View
          style={[StyleSheet.absoluteFill, { borderRadius: radius.full, backgroundColor: color.action }, capsule]}
        />
        {options.tabBarIcon?.({ focused, color: focused ? color.onAction : color.text, size: 23 })}
        {badge != null && (
          <View style={[styles.badge, {
            minWidth: space[16], minHeight: space[16], borderRadius: radius.full,
            backgroundColor: badgeStyle?.backgroundColor ?? color.action, paddingHorizontal: space[4],
            borderColor: color.surface,
          }]}>
            <Text variant="metadata" numberOfLines={1} style={{ color: badgeStyle?.color ?? color.onAction, fontSize: badgeStyle?.fontSize ?? typography.metadata.size }}>
              {badge}
            </Text>
          </View>
        )}
      </Animated.View>
    </PlatformPressable>
  );
}

function useKeyboardOpen() {
  const [keyboardOpen, setKeyboardOpen] = useState(() => Keyboard.isVisible());

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setKeyboardOpen(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  return keyboardOpen;
}

export function useFloatingTabBarScrollInset() {
  const { bottom } = useSafeAreaInsets();
  const { space } = useTheme();
  const keyboardOpen = useKeyboardOpen();
  return space[12] + (keyboardOpen ? 0 : bottom + space[8] + space[64]);
}

export default function FloatingTabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const { color, radius, space } = useTheme();
  const { buildHref } = useLinkBuilder();
  const keyboardOpen = useKeyboardOpen();
  const focusedOptions = descriptors[state.routes[state.index].key].options;
  const barStyle = StyleSheet.flatten(focusedOptions.tabBarStyle);
  const compact = useNavigationMotion();
  const { width } = useWindowDimensions();
  const left = Math.max(insets.left, space[16]);
  const right = Math.max(insets.right, space[16]);
  const visibleTabs = state.routes.filter(route =>
    StyleSheet.flatten(descriptors[route.key].options.tabBarItemStyle)?.display !== "none",
  ).length;
  const height = space[64];
  const padding = space[4] + StyleSheet.hairlineWidth;
  const target = minimumCapsuleScale(width - left - right, visibleTabs, padding * 2);
  const scale = useDerivedValue(() => withTiming(compact?.value ? target : 1, {
    duration: 300,
    easing: Easing.out(Easing.cubic),
    reduceMotion: ReduceMotion.System,
  }));
  const backgroundMotion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const actionsMotion = useAnimatedStyle(() => ({
    width: `${scale.value * 100}%`,
    paddingHorizontal: padding * scale.value,
  }));
  if ((barStyle && "display" in barStyle && barStyle.display === "none")
      || (focusedOptions.tabBarHideOnKeyboard && keyboardOpen)) {
    return null;
  }

  return (
    <View pointerEvents="box-none" style={{
      position: "absolute",
      left,
      right,
      height,
      bottom: insets.bottom + space[8],
      zIndex: 1,
    }}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.pill, {
        borderRadius: radius.full,
        backgroundColor: color.surface,
        borderColor: color.divider,
        shadowColor: color.text,
      }, backgroundMotion]} />
      <Animated.View accessibilityRole="tablist" pointerEvents="box-none" style={[styles.actions, actionsMotion]}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          if (StyleSheet.flatten(options.tabBarItemStyle)?.display === "none") return null;
          const focused = state.index === index;
          return (
            <FloatingTabItem
              key={route.key}
              route={route}
              options={options}
              focused={focused && route.name !== createTabRoute}
              scale={scale}
              height={height}
              href={route.name === createTabRoute ? undefined : buildHref(route.name, route.params)}
              {...tabBarActions(navigation, state.key, route, focused, options.tabBarRepeatedPressBehavior)}
            />
          );
        })}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    transformOrigin: "center bottom",
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 3,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  actions: { flex: 1, flexDirection: "row", alignSelf: "center" },
  item: { flex: 1, minWidth: tabTouchWidth, minHeight: 48, justifyContent: "center", alignItems: "center" },
  iconFrame: { width: "90%", maxWidth: 64, height: 44, justifyContent: "center", alignItems: "center" },
  badge: {
    position: "absolute", right: 0, top: -3, maxWidth: 40, borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center", justifyContent: "center",
  },
});
