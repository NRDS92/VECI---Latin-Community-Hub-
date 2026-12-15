import type { ReactElement, ReactNode } from "react";
import { Linking } from "react-native";
import { EventGallery, EventHero } from "./EventDetailMedia";
import { EventContactActions } from "./EventDetailSections";
import { eventDetailCopy } from "../screens/eventDetail.copy";

const { renderToStaticMarkup } = jest.requireActual<{ renderToStaticMarkup: (element: ReactElement) => string }>("react-dom/server");
const mockPress = jest.fn<void, [{ onPress?: () => void; accessibilityLabel?: string; children?: ReactNode }]>();
jest.mock("react-native", () => ({
  View: ({ children }: { children?: ReactNode }) => children,
  Pressable: (props: Parameters<typeof mockPress>[0]) => { mockPress(props); return props.children; },
  Modal: ({ visible, children }: { visible: boolean; children?: ReactNode }) => visible ? children : null,
  ActivityIndicator: () => null, Image: () => null, StyleSheet: { absoluteFill: {} },
  Linking: { openURL: jest.fn().mockResolvedValue(undefined) }, Alert: { alert: jest.fn() },
}));
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("react-native-safe-area-context", () => ({ SafeAreaView: ({ children }: { children?: ReactNode }) => children }));
jest.mock("../../../shared/ui/primitives", () => ({
  useTheme: () => ({ color: {}, radius: {}, space: {} }),
  Text: ({ children }: { children?: ReactNode }) => children,
}));
jest.mock("expo-router", () => ({ router: {} }));
jest.mock("../../discover/communities/useCommunityDiscover", () => ({}));
jest.mock("../api/resolveEventBusinessOrganizer", () => ({}));
jest.mock("./EventCard", () => () => null);
const copy = eventDetailCopy.en;

beforeEach(() => jest.clearAllMocks());

it("connects the three accessible hero buttons to back, native share, and favorites handlers", () => {
  const handlers = { back: jest.fn(), share: jest.fn(), onFavorite: jest.fn() };
  renderToStaticMarkup(<EventHero copy={copy} top={24} favorite={false} {...handlers} />);
  expect(mockPress.mock.calls.map(([props]) => props.accessibilityLabel)).toEqual([copy.back, copy.share, copy.favorite]);
  for (const [props] of mockPress.mock.calls) props.onPress?.();
  Object.values(handlers).forEach(handler => expect(handler).toHaveBeenCalledTimes(1));
});

it("renders an accessible trigger for every real gallery image and none for an empty gallery", () => {
  expect(renderToStaticMarkup(<EventGallery copy={copy} images={[]} />)).toBe("");
  renderToStaticMarkup(<EventGallery copy={copy} images={["https://example.test/one", "https://example.test/two"]} />);
  expect(mockPress.mock.calls.map(([props]) => props.accessibilityLabel)).toEqual(["Event image 1", "Event image 2"]);
});

it("wires a supplied contact to its validated external action and omits invalid contacts", () => {
  renderToStaticMarkup(<EventContactActions copy={copy} event={{
    title: "Test", contact: { email: "hello@example.test", website: "javascript:alert(1)" },
  }} />);
  expect(mockPress).toHaveBeenCalledTimes(1);
  mockPress.mock.calls[0][0].onPress?.();
  expect(Linking.openURL).toHaveBeenCalledWith("mailto:hello@example.test");
});
