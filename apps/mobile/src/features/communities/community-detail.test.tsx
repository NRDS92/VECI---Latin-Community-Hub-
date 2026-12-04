import type { ReactElement } from "react";
import { Alert } from "react-native";
import CommunityPage from "../../../app/community/[slug]";
import { getMembershipStatus, getPublicCommunityBySlug, getPublicCommunityEvents, listCommunityPosts } from "./communities.api";

let mockToken: string | null;
const mockSetters: jest.Mock[] = [];
let mockEffect: () => (() => void) | undefined;

jest.mock("react", () => ({
  ...jest.requireActual("react"),
  useState: (initial: unknown) => {
    const setState = jest.fn();
    mockSetters.push(setState);
    return [initial, setState];
  },
  useEffect: (effect: typeof mockEffect) => { mockEffect = effect; },
}));
jest.mock("react-native", () => ({ Alert: { alert: jest.fn() }, View: "View", ActivityIndicator: "ActivityIndicator" }));
jest.mock("expo-router", () => ({ useLocalSearchParams: () => ({ slug: "berlin" }) }));
jest.mock("../../shared/context/AuthContext", () => ({
  useAuth: () => ({ token: mockToken, setShowLoginModal: jest.fn() }),
}));
jest.mock("./communities.api", () => ({
  getPublicCommunityBySlug: jest.fn(), getPublicCommunityEvents: jest.fn(),
  getMembershipStatus: jest.fn(), listCommunityPosts: jest.fn(),
}));

const community = { id: "community-1", name: "Berlin" };
const membership = { status: "active", role: "member" };
const posts = [{ id: "post-1" }];
const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

function mount(token: string | null) {
  mockToken = token;
  mockSetters.length = 0;
  const page = CommunityPage() as ReactElement<{ slug: string }, (props: { slug: string }) => ReactElement>;
  page.type(page.props);
  const cleanup = mockEffect();
  return { cleanup, key: page.key, setters: [...mockSetters] };
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getPublicCommunityBySlug).mockResolvedValue(community as Awaited<ReturnType<typeof getPublicCommunityBySlug>>);
  jest.mocked(getPublicCommunityEvents).mockResolvedValue([]);
});

test("loads public detail and events without checking membership when signed out", async () => {
  const { setters } = mount(null);
  await flush();
  expect(setters[0]).toHaveBeenCalledWith(community);
  expect(getPublicCommunityEvents).toHaveBeenCalledWith(community.id);
  expect(getMembershipStatus).not.toHaveBeenCalled();
  expect(listCommunityPosts).not.toHaveBeenCalled();
  expect(Alert.alert).not.toHaveBeenCalled();
});

test("loads the private forum for an active session", async () => {
  jest.mocked(getMembershipStatus).mockResolvedValue(membership as Awaited<ReturnType<typeof getMembershipStatus>>);
  jest.mocked(listCommunityPosts).mockResolvedValue(posts as Awaited<ReturnType<typeof listCommunityPosts>>);
  const { setters } = mount("valid");
  await flush();
  expect(setters[1]).toHaveBeenCalledWith(membership);
  expect(setters[2]).toHaveBeenCalledWith(posts);
  expect(Alert.alert).not.toHaveBeenCalled();
});

test.each([401, 403])("retains public detail and clears private state after HTTP %s", async (status) => {
  jest.mocked(getMembershipStatus).mockResolvedValueOnce(membership as Awaited<ReturnType<typeof getMembershipStatus>>);
  jest.mocked(listCommunityPosts).mockResolvedValueOnce(posts as Awaited<ReturnType<typeof listCommunityPosts>>);
  const previous = mount("valid");
  await flush();
  expect(previous.setters[2]).toHaveBeenCalledWith(posts);
  previous.cleanup?.();
  jest.clearAllMocks();
  jest.mocked(getMembershipStatus).mockRejectedValue({ isAxiosError: true, response: { status } });
  const current = mount("expired");
  await flush();
  expect(current.key).not.toBe(previous.key);
  expect(current.setters[0]).toHaveBeenCalledWith(community);
  expect(current.setters[1]).toHaveBeenCalledWith(null);
  expect(current.setters[2]).toHaveBeenCalledWith([]);
  expect(listCommunityPosts).not.toHaveBeenCalled();
  expect(Alert.alert).not.toHaveBeenCalled();
});

test("ignores an old member response once its session context is gone", async () => {
  let complete!: (value: Awaited<ReturnType<typeof getMembershipStatus>>) => void;
  jest.mocked(getMembershipStatus).mockImplementation(() => new Promise((resolve) => { complete = resolve; }));
  const previous = mount("valid");
  await flush();
  previous.cleanup?.();
  mount(null);
  complete(membership as Awaited<ReturnType<typeof getMembershipStatus>>);
  await flush();
  expect(listCommunityPosts).not.toHaveBeenCalled();
  expect(previous.setters[1]).not.toHaveBeenCalled();
  expect(previous.setters[2]).not.toHaveBeenCalled();
});
