import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { tabBarActions } from "./tabBarActions";

jest.mock("@react-navigation/native", () => ({
  CommonActions: { navigate: (name: string, params: object) => ({ type: "NAVIGATE", payload: { name, params } }) },
}));

function prepare(name: string, focused = false, blocked = false) {
  const dispatch = jest.fn();
  const emit = jest.fn().mockReturnValue({ defaultPrevented: blocked });
  const navigation = { emit, dispatch } as unknown as BottomTabBarProps["navigation"];
  const route = { key: name + "-key", name, params: { source: "tab" } };
  return { dispatch, emit, route, ...tabBarActions(navigation, "main-tabs", route, focused) };
}

it.each(["index", "communities", "create-event", "favorites", "profile"])(
  "emits a tab press and navigates to %s",
  name => {
    const { dispatch, emit, route, onPress } = prepare(name);
    onPress();
    expect(emit).toHaveBeenCalledWith(expect.objectContaining({ type: "tabPress", target: route.key, canPreventDefault: true }));
    expect(dispatch).toHaveBeenCalledWith({
      type: "NAVIGATE", target: "main-tabs", payload: { name, params: route.params },
    });
  },
);

it.each(["create-event", "profile"])("respects the sign-in guard for %s", name => {
  const { dispatch, emit, onPress } = prepare(name, false, true);
  onPress();
  expect(emit).toHaveBeenCalled();
  expect(dispatch).not.toHaveBeenCalled();
});

it("keeps the existing reselect and long-press behavior", () => {
  const { dispatch, emit, route, onPress, onLongPress } = prepare("index", true);
  onPress();
  expect(emit).toHaveBeenCalledWith(expect.objectContaining({
    data: { behavior: { scrollToTop: true, popToTop: true } },
  }));
  expect(dispatch).not.toHaveBeenCalled();
  onLongPress();
  expect(emit).toHaveBeenLastCalledWith({ type: "tabLongPress", target: route.key });
});
