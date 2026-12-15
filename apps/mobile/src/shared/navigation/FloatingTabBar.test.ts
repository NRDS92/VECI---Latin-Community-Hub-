import { createElement, type ReactElement, type ReactNode } from "react";
import type { BottomTabBarProps, BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";
import FloatingTabBar, { useFloatingTabBarScrollInset } from "./FloatingTabBar";

const mockKeyboardVisible = jest.fn(() => false);
const mockFrameStyle = jest.fn();

jest.mock("react-native", () => ({
  Keyboard: { isVisible: () => mockKeyboardVisible() },
  Platform: { OS: "android" },
  useWindowDimensions: () => ({ width: 360 }),
  StyleSheet: { create: (value: object) => value, flatten: (value: unknown) => value, hairlineWidth: 1 },
  View: ({ children, style }: { children: ReactNode; style: unknown }) => {
    mockFrameStyle(style);
    return createElement("div", null, children);
  },
}));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ bottom: 24 }) }));
jest.mock("@react-navigation/elements", () => ({
  PlatformPressable: ({ children, accessibilityLabel, accessibilityState }: {
    children: ReactNode; accessibilityLabel: string; accessibilityState: { selected: boolean };
  }) => createElement("button", {
    "aria-label": accessibilityLabel, "aria-selected": accessibilityState.selected,
  }, children),
}));
jest.mock("@react-navigation/native", () => ({ useLinkBuilder: () => ({ buildHref: () => "/" }) }));
jest.mock("./NavigationMotion", () => ({ useNavigationMotion: () => null }));
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: ({ children }: { children?: ReactNode }) => createElement("div", null, children) },
  ReduceMotion: { System: "system" },
  useDerivedValue: () => ({ value: 1 }),
  useAnimatedStyle: () => ({}),
}));
jest.mock("../ui/primitives", () => ({
  Text: ({ children }: { children: ReactNode }) => createElement("span", null, children),
  useTheme: () => ({ color: {}, radius: { full: 9999 }, space: { 4: 4, 8: 8, 12: 12, 16: 16, 64: 64 }, typography: { metadata: { size: 12 } } }),
}));

const { renderToStaticMarkup } = jest.requireActual<{ renderToStaticMarkup: (element: ReactElement) => string }>(
  "react-dom/server",
);

function renderBar(options: BottomTabNavigationOptions = {}) {
  const props = {
    insets: { bottom: 24, left: 0, right: 0, top: 0 },
    state: { index: 0, key: "tabs", routes: [{ name: "communities", key: "communities-key" }] },
    descriptors: { "communities-key": { options: { title: "Communities", ...options } } },
    navigation: {},
  } as unknown as BottomTabBarProps;
  return renderToStaticMarkup(createElement(FloatingTabBar, props));
}

beforeEach(() => {
  mockKeyboardVisible.mockReturnValue(false);
  mockFrameStyle.mockClear();
});

it("floats above the bottom safe area without painting an outer background", () => {
  const markup = renderBar({ tabBarBadge: 3 });
  const wrapper = mockFrameStyle.mock.calls[0][0];
  expect(wrapper).toMatchObject({ position: "absolute", left: 16, right: 16, bottom: 32 });
  expect(wrapper).not.toHaveProperty("backgroundColor");
  expect(wrapper).not.toHaveProperty("paddingBottom");
  expect(markup).toContain('aria-label="Communities, 3"');
  expect(markup).toContain('aria-selected="true"');
  expect(markup).toContain(">3<");
});

it("honors route-level hiding and releases the layout space while the keyboard is open", () => {
  expect(renderBar({ tabBarStyle: { display: "none" } })).toBe("");
  mockKeyboardVisible.mockReturnValue(true);
  expect(renderBar({ tabBarHideOnKeyboard: true })).toBe("");
});

it("pads the last scroll item above the pill and drops that clearance when the keyboard opens", () => {
  function ScrollInset() {
    return createElement("span", null, useFloatingTabBarScrollInset());
  }
  expect(renderToStaticMarkup(createElement(ScrollInset))).toBe("<span>108</span>");
  mockKeyboardVisible.mockReturnValue(true);
  expect(renderToStaticMarkup(createElement(ScrollInset))).toBe("<span>12</span>");
});