import type { ReactElement, ReactNode } from "react";
import { router } from "expo-router";
import CreateContentSheet from "./CreateContentSheet";
import ManageContentSheet from "./ManageContentSheet";

const mockOptions: { label: string; onPress: () => void }[] = [];
const mockModal = jest.fn();
const mockLogin = jest.fn();
let mockSignedIn = true;
const { renderToStaticMarkup } = jest.requireActual<{ renderToStaticMarkup: (element: ReactElement) => string }>("react-dom/server");

jest.mock("./ContentActionItem", () => (item: (typeof mockOptions)[number]) => { mockOptions.push(item); return null; });
jest.mock("../../discover/communities/communityDiscover.copy", () => ({ communityLocale: () => "en" }));
jest.mock("../../../shared/context/AuthContext", () => ({
  useAuth: () => ({ user: mockSignedIn ? { id: "owner" } : null, setShowLoginModal: mockLogin }),
}));
jest.mock("../../../shared/ui/primitives", () => ({
  useTheme: () => ({ color: {}, radius: {}, space: { 8: 8, 12: 12, 16: 16 } }),
  Text: ({ children }: { children?: ReactNode }) => children,
  IconButton: () => null,
}));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ bottom: 20, left: 0, right: 0 }) }));
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("react-native", () => {
  const passthrough = ({ children }: { children?: ReactNode }) => children;
  return {
    View: passthrough, ScrollView: passthrough, Pressable: () => null,
    Modal: (props: { children?: ReactNode }) => { mockModal(props); return props.children; },
    Keyboard: { dismiss: jest.fn() }, StyleSheet: { absoluteFill: {} },
  };
});

beforeEach(() => {
  jest.clearAllMocks();
  mockOptions.length = 0;
  mockSignedIn = true;
});

it.each([
  [CreateContentSheet, [
    ["Create Event", "/(tabs)/create-event"],
    ["Create Business", "/business/CreateBusinessScreen"],
    ["Create Professional Profile", "/freelancer/create"],
    ["Create Community", "/community/create"],
  ]],
  [ManageContentSheet, [
    ["My Events", "/profile/my-events"],
    ["My Businesses", "/business/MyBusinessesScreen"],
    ["My Professional Profile", "/freelancer/my"],
    ["My Communities", "/community/my"],
  ]],
] as const)("routes each of the four actions through the authenticated sheet", (Sheet, expected) => {
  const dismiss = jest.fn();
  renderToStaticMarkup(<Sheet visible dismiss={dismiss} />);
  expect(mockOptions.map(item => item.label)).toEqual(expected.map(([label]) => label));
  mockOptions.forEach(item => item.onPress());
  expect(jest.mocked(router.push).mock.calls).toEqual(expected.map(([, href]) => [href]));
  expect(dismiss).toHaveBeenCalledTimes(4);
  expect(mockModal.mock.calls[0][0].onRequestClose).toBe(dismiss);
});

it("dismisses and opens authentication if the session disappears while a sheet is open", () => {
  mockSignedIn = false;
  const dismiss = jest.fn();
  renderToStaticMarkup(<CreateContentSheet visible dismiss={dismiss} />);
  mockOptions[0].onPress();
  expect(dismiss).toHaveBeenCalled();
  expect(mockLogin).toHaveBeenCalledWith(true);
  expect(router.push).not.toHaveBeenCalled();
});
