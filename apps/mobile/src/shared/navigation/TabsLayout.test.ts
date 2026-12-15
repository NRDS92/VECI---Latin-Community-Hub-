jest.mock("./NavigationMotion", () => ({
  NavigationMotionProvider: ({ children }: { children: import("react").ReactNode }) => children,
}));

import { createElement, type ReactElement, type ReactNode } from "react";
import TabsLayout from "../../../app/(tabs)/_layout";

const mockShowLogin = jest.fn();
const mockUseAuth = jest.fn();
const mockScreen = jest.fn();

jest.mock("../../shared/context/AuthContext", () => ({ useAuth: () => mockUseAuth() }));
jest.mock("../../features/discover/communities/communityDiscover.copy", () => ({ communityLocale: () => "en" }));
jest.mock("react-native", () => ({ Keyboard: { dismiss: jest.fn() } }));
jest.mock("../../features/user/profile/CreateContentSheet", () => () => null);
jest.mock("./FloatingTabBar", () => () => null);
jest.mock("../../shared/ui/primitives", () => ({
  useTheme: () => ({ color: { canvas: "#fff" } }),
  Avatar: ({ source }: { source: string }) => createElement("span", { "data-avatar": source }),
}));
jest.mock("@expo/vector-icons", () => ({
  Ionicons: ({ name }: { name: string }) => createElement("span", { "data-icon": name }),
}));
jest.mock("expo-router", () => ({
  Tabs: Object.assign(({ children }: { children: ReactNode }) => createElement("div", null, children), {
    Screen: (props: unknown) => { mockScreen(props); return null; },
  }),
}));

const { renderToStaticMarkup } = jest.requireActual<{ renderToStaticMarkup: (element: ReactElement) => string }>(
  "react-dom/server",
);

function renderTabs(profileImage?: string) {
  mockScreen.mockClear();
  mockShowLogin.mockClear();
  mockUseAuth.mockReturnValue({
    user: profileImage ? { profileImage } : null,
    setShowLoginModal: mockShowLogin,
  });
  renderToStaticMarkup(createElement(TabsLayout));
  return mockScreen.mock.calls.map(([screen]) => screen) as {
    name: string;
    listeners?: { tabPress: (event: { preventDefault: () => void }) => void };
    options: { title: string; tabBarIcon: (props: { color: string; size: number }) => ReactElement };
  }[];
}

it("keeps all five tabs and attaches the existing guest guards only to Create and Profile", () => {
  const tabs = renderTabs();
  expect(tabs.map(tab => [tab.name, tab.options.title])).toEqual([
    ["index", "Discover"], ["communities", "Communities"], ["create-event", "Create"],
    ["favorites", "Favorites"], ["profile", "Profile"],
  ]);
  const guarded = tabs.filter(tab => tab.listeners);
  expect(guarded.map(tab => tab.name)).toEqual(["create-event", "profile"]);
  for (const tab of guarded) {
    const event = { preventDefault: jest.fn() };
    tab.listeners?.tabPress(event);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  }
  expect(mockShowLogin).toHaveBeenCalledTimes(2);
});

it("uses the profile icon for a guest and the avatar for an authenticated owner", () => {
  const [guestProfile] = renderTabs().filter(tab => tab.name === "profile");
  expect(renderToStaticMarkup(guestProfile.options.tabBarIcon({ color: "#fff", size: 23 }))).toContain('data-icon="person-outline"');

  const [profile] = renderTabs("https://example.test/avatar.jpg").filter(tab => tab.name === "profile");
  expect(renderToStaticMarkup(profile.options.tabBarIcon({ color: "#fff", size: 23 }))).toContain('data-avatar="https://example.test/avatar.jpg"');
  const event = { preventDefault: jest.fn() };
  profile.listeners?.tabPress(event);
  expect(event.preventDefault).not.toHaveBeenCalled();
  expect(mockShowLogin).not.toHaveBeenCalled();
});
