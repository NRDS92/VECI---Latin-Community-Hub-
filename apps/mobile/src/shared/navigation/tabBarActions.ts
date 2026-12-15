import type { BottomTabBarProps, BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";
import { CommonActions } from "@react-navigation/native";

export function tabBarActions(
  navigation: BottomTabBarProps["navigation"],
  navigatorKey: string,
  route: BottomTabBarProps["state"]["routes"][number],
  focused: boolean,
  repeatedPress?: BottomTabNavigationOptions["tabBarRepeatedPressBehavior"],
) {
  return {
    onPress() {
      const event = navigation.emit({
        type: "tabPress",
        target: route.key,
        canPreventDefault: true,
        data: {
          behavior: {
            scrollToTop: focused && repeatedPress?.scrollToTop !== false,
            popToTop: focused && repeatedPress?.popToTop !== false,
          },
        },
      });
      if (!focused && !event.defaultPrevented) {
        navigation.dispatch({
          ...CommonActions.navigate(route.name, route.params),
          target: navigatorKey,
        });
      }
    },
    onLongPress() {
      navigation.emit({ type: "tabLongPress", target: route.key });
    },
  };
}
