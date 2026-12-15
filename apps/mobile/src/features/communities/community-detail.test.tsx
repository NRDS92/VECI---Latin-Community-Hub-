import { createElement, type ReactElement } from "react";
import type { PublicEvent } from "@ndrs92/contracts";
import CommunityDetailScreen from "./CommunityDetailScreen";
import { communityPermissions, nextCommunityCursor, splitCommunityEvents } from "./community-detail.model";

const { renderToStaticMarkup } = jest.requireActual<{ renderToStaticMarkup: (element: ReactElement) => string }>("react-dom/server");
let mockToken: string | null;
let mockMembership: unknown;
let mockMembershipError: unknown;
const mockQuery = jest.fn(({ queryKey, enabled }: { queryKey: unknown[]; enabled: boolean }) => {
  if (queryKey[0] === "community-profile") return { data: { id: "c1", memberCount: 4 } };
  return { data: mockMembership, isError: Boolean(mockMembershipError), error: mockMembershipError, enabled };
});
jest.mock("react-native", () => ({ Alert: { alert: jest.fn() }, ScrollView: "div", View: "div", StatusBar: () => null, useColorScheme: () => "light" }));
jest.mock("react-native-safe-area-context", () => ({ SafeAreaView: "div" }));
jest.mock("@react-navigation/native", () => ({ useIsFocused: () => true }));
jest.mock("expo-router", () => ({ router: {} }));
jest.mock("@tanstack/react-query", () => ({
  useQuery: (options: Parameters<typeof mockQuery>[0]) => mockQuery(options),
  useQueryClient: () => ({}), useMutation: () => ({}),
}));
jest.mock("../../shared/context/AuthContext", () => ({ useAuth: () => ({ token: mockToken, setShowLoginModal: jest.fn() }) }));
jest.mock("../../shared/navigation/FloatingTabBar", () => ({ useFloatingTabBarScrollInset: () => 60 }));
jest.mock("../../shared/ui/primitives", () => ({ useTheme: () => ({ color: {}, space: {} }), Button: () => null }));
jest.mock("./communities.api", () => ({}));
jest.mock("./CommunityHeader", () => () => null);
jest.mock("./CommunityTabs", () => ({ __esModule: true, default: ({ active }: { active: string }) => "tab:" + active }));
jest.mock("./CommunityWall", () => ({ __esModule: true, default: ({ member, manager }: { member: boolean; manager: boolean }) =>
  "wall:" + member + ":" + manager }));
jest.mock("./CommunityAbout", () => () => "about-mounted");
jest.mock("./CommunityEvents", () => () => "events-mounted");

beforeEach(() => {
  mockToken = null;
  mockMembership = undefined;
  mockMembershipError = undefined;
  mockQuery.mockClear();
});

test("opens on Wall, with no membership request or private wall access when signed out", () => {
  const page = renderToStaticMarkup(createElement(CommunityDetailScreen, { slug: "community" }));
  expect(page).toContain("tab:wall");
  expect(page).toContain("wall:false:false");
  expect(page).not.toContain("about-mounted");
  expect(page).not.toContain("events-mounted");
  expect(mockQuery.mock.calls[1][0].enabled).toBe(false);
});

test.each(["owner", "admin", "member"])("grants only the appropriate actions to an active %s", role => {
  mockToken = "test-session";
  mockMembership = { membership: { communityId: "c1", status: "active", role } };
  const page = renderToStaticMarkup(createElement(CommunityDetailScreen, { slug: "community" }));
  expect(page).toContain("wall:true:" + (role !== "member"));
});

test.each([401, 403])("withholds private controls after HTTP %s, even when old membership data exists", status => {
  mockToken = "test-session";
  mockMembership = { membership: { communityId: "c1", status: "active", role: "owner" } };
  mockMembershipError = { isAxiosError: true, response: { status } };
  expect(renderToStaticMarkup(createElement(CommunityDetailScreen, { slug: "community" }))).toContain("wall:false:false");
});

test("denies private controls to a banned or pending owner", () => {
  for (const status of ["banned", "pending"] as const) {
    expect(communityPermissions({ communityId: "c1", status, role: "owner" })).toEqual({ member: false, manager: false });
  }
});

test("uses the publication profile window end date and preserves server order", () => {
  const now = Date.parse("2026-12-12T12:00:00Z");
  const event = (id: string, dateStart: string, dateEnd?: string) => ({ id, dateStart, dateEnd }) as PublicEvent;
  const ongoing = event("ongoing", "2026-12-12T11:00:00Z", "2026-12-12T13:00:00Z");
  const upcoming = event("upcoming", "2026-12-13T12:00:00Z");
  const ended = event("ended", "2026-12-12T11:00:00Z", "2026-12-12T12:00:00Z");
  const older = event("older", "2026-12-11T12:00:00Z");
  expect(splitCommunityEvents([ongoing, upcoming, ended, older], now)).toEqual({ current: [ongoing, upcoming], previous: [ended, older] });
});

test("a repeated cursor ends the wall or comment request sequence", () => {
  expect(nextCommunityCursor({ nextCursor: "b" }, [], "a", [undefined, "a"])).toBe("b");
  expect(nextCommunityCursor({ nextCursor: "a" }, [], "a", [undefined, "a"])).toBeUndefined();
});
