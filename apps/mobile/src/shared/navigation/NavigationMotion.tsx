import { createContext, useCallback, useContext, type PropsWithChildren } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { useAnimatedScrollHandler, useSharedValue, type SharedValue } from "react-native-reanimated";
import { trackNavigationScroll } from "./navigationScroll";

const NavigationMotion = createContext<SharedValue<boolean> | null>(null);

export function NavigationMotionProvider({ children }: PropsWithChildren) {
  const compact = useSharedValue(false);
  return <NavigationMotion.Provider value={compact}>{children}</NavigationMotion.Provider>;
}

export function useNavigationMotion() {
  return useContext(NavigationMotion);
}

/** Attach to the primary vertical scroller of a tab. Nested and horizontal lists stay independent. */
export function useNavigationScroll() {
  const compact = useNavigationMotion();
  const active = useSharedValue(false);
  const anchor = useSharedValue<number | null>(null);

  useFocusEffect(useCallback(() => {
    if (!compact) return;
    anchor.value = null;
    compact.value = false;
    active.value = true;
    return () => {
      active.value = false;
      compact.value = false;
    };
  }, [active, anchor, compact]));

  return useAnimatedScrollHandler({
    onBeginDrag: event => {
      if (!compact || !active.value) return;
      const maximum = Math.max(0, event.contentSize.height - event.layoutMeasurement.height);
      anchor.value = Math.max(0, Math.min(event.contentOffset.y, maximum));
    },
    onScroll: event => {
      if (!compact || !active.value) return;
      const previous = compact.value;
      const next = trackNavigationScroll(
        { compact: previous, anchor: anchor.value },
        event.contentOffset.y,
        event.contentSize.height - event.layoutMeasurement.height,
      );
      anchor.value = next.anchor;
      if (next.compact !== previous) compact.value = next.compact;
    },
  });
}
