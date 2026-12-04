import { Children, isValidElement, useContext, useState, type ReactElement, type ReactNode } from "react";
import { Avatar, Badge, Button, Divider, IconButton, Text, useTheme } from "../../src/shared/ui/primitives";

import { useFonts } from "expo-font";
import { fontStyle, TypographyProvider } from "../../src/shared/ui/primitives/typography";

jest.mock("expo-font", () => ({ useFonts: jest.fn() }));

declare const pilotTokenThemes: typeof import("@veci/design-tokens/native").themes;

jest.mock("@veci/design-tokens/native", () => ({
  getTheme: () => pilotTokenThemes.light,
}));

jest.mock("@expo/vector-icons", () => ({ Ionicons: "Ionicons" }));

jest.mock("react", () => ({ ...jest.requireActual("react"), useState: jest.fn(), useContext: jest.fn(() => "pending") }));

jest.mock("react-native", () => ({
  ActivityIndicator: "ActivityIndicator",
  Image: "Image",
  StyleSheet: { hairlineWidth: 0.5, absoluteFill: { position: "absolute" } },
  Platform: { OS: "android" },
  Pressable: "Pressable",
  Text: "NativeText",
  View: "View",
  useColorScheme: () => "light",
}));

type ElementProps = {
  children?: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityRole?: string;
  role?: string;
  accessibilityLabel?: string;
  accessibilityElementsHidden?: boolean;
  importantForAccessibility?: string;
  accessible?: boolean;
  accessibilityState?: { disabled: boolean; busy: boolean; checked?: boolean };
  style?: Record<string, unknown> | Record<string, unknown>[];
};

// This inspects props passed to mocked native hosts. Android rendering is checked separately.
function resolveElement(element: ReactElement): ElementProps {
  if (typeof element.type === "function") {
    const render = element.type as (props: unknown) => ReactElement;
    return resolveElement(render(element.props));
  }
  return element.props as ElementProps;
}

test.each(["Save changes", "Änderungen speichern", "Guardar cambios"])(
  "forwards localized label %s to the native button",
  (label) => {
    const press = jest.fn();
    const props = resolveElement(<Button label={label} onPress={press} />);
    expect(props.accessibilityLabel).toBe(label);
    expect(props.accessibilityRole).toBe("button");
    props.onPress?.();
    expect(press).toHaveBeenCalledTimes(1);
  }
);

test.each([true, false])("blocks activation while busy=%s or disabled", (loading) => {
  const press = jest.fn();
  const props = resolveElement(<Button label="Save" loading={loading} disabled={!loading} onPress={press} />);
  expect(props.disabled).toBe(true);
  expect(props.accessibilityState).toMatchObject({ busy: loading, disabled: true });
  expect(props.onPress).toBeUndefined();
  expect(press).not.toHaveBeenCalled();
});

test.each([true, false, undefined])("exposes the icon button role and checked=%s", (checked) => {
  const props = resolveElement(
    <IconButton accessibilityLabel="Favorito" checked={checked} renderIcon={() => <Text>Decoration</Text>} />
  );
  expect(props.accessibilityLabel).toBe("Favorito");
  expect(props.accessibilityRole).toBe(checked === undefined ? "button" : "togglebutton");
  expect(props.accessibilityState?.checked).toBe(checked);
  expect(resolveElement(props.children as ReactElement)).toMatchObject({
    accessible: false,
    accessibilityElementsHidden: true,
    importantForAccessibility: "no-hide-descendants",
  });
});

test("infers native headings only for display and heading typography", () => {
  expect(resolveElement(<Text variant="display" />).accessibilityRole).toBe("header");
  expect(resolveElement(<Text variant="headingSm" />).accessibilityRole).toBe("header");
  expect(resolveElement(<Text variant="body" />).accessibilityRole).toBeUndefined();
  expect(resolveElement(<Text variant="headingMd" accessibilityRole="link" />).accessibilityRole).toBe("link");
});

test("metadata defaults to muted text without inferring a heading", () => {
  const metadata = resolveElement(<Text variant="metadata" />);
  expect(metadata.accessibilityRole).toBeUndefined();
  expect((metadata.style as Record<string, unknown>[])[0].color).toBe(useTheme().color.muted);
  expect((resolveElement(<Text variant="metadata" tone="default" />).style as Record<string, unknown>[])[0].color).toBe(useTheme().color.text);
});

test.each(["neutral", "success", "warning", "error", "info"] as const)(
  "renders a static %s badge with the approved fill, radius and label color",
  (tone) => {
    const label = "Información sobre horarios, accesibilidad y participación";
    const badge = useTheme().component.badge;
    for (const size of ["sm", "md"] as const) {
      const props = resolveElement(<Badge label={label} size={size} tone={tone}
        renderIcon={() => <Text accessibilityLabel="Decorative">i</Text>} />);
      expect(props.onPress).toBeUndefined();
      expect(props.accessibilityRole).toBeUndefined();
      expect(props.style).toMatchObject({
        backgroundColor: badge.fill, borderRadius: 4, paddingHorizontal: size === "sm" ? 8 : 12,
      });
      const [icon, text] = childElements(props);
      expect(resolveElement(icon)).toMatchObject({
        accessible: false,
        accessibilityElementsHidden: true,
        importantForAccessibility: "no-hide-descendants",
      });
      const nativeText = resolveElement(text);
      expect(nativeText.children).toBe(label);
      expect(nativeText.style).toContainEqual({
        color: badge.text[tone === "info" ? "information" : tone], flexShrink: 1,
      });
      expect(nativeText).not.toHaveProperty("numberOfLines");
    }
  }
);

test("Avatar retains its dimensions across loading, decoding, failure and a missing source", () => {
  const onImageError = jest.fn();
  const setState = jest.fn();
  const render = (state: string, source?: string) => {
    jest.mocked(useState).mockReturnValueOnce([state, setState]);
    return resolveElement(<Avatar size="lg" initials="AL" source={source}
      accessibilityLabel="Ana López" onImageError={onImageError} />);
  };

  const pending = render("pending", "file:///avatar.png");
  const pendingImage = childElements(pending).find((child) => String(child.type) === "Image")!;
  const handlers = pendingImage.props as { onLoad: () => void; onError: () => void };
  handlers.onLoad();
  expect(setState).toHaveBeenLastCalledWith("ready");
  const ready = render("ready", "file:///avatar.png");
  handlers.onError();
  expect(onImageError).toHaveBeenCalledTimes(1);
  expect(setState).toHaveBeenLastCalledWith("failed");
  const failed = render("failed", "file:///avatar.png");
  const missing = render("pending");

  const radius = pilotTokenThemes.light.component.avatar.radius;
  for (const state of [pending, ready, failed, missing]) {
    expect(state.style).toMatchObject({ width: 64, height: 64, borderRadius: radius });
    expect(state).toMatchObject({ accessibilityRole: "image", accessibilityLabel: "Ana López", accessible: true });
  }
  expect(pending.accessibilityState?.busy).toBe(true);
  expect(ready.accessibilityState?.busy).toBe(false);
  for (const fallback of [failed, missing]) {
    const [decoration] = childElements(fallback);
    expect(childElements(fallback)).toHaveLength(1);
    expect(resolveElement(childElements(resolveElement(decoration))[0]).children).toBe("AL");
  }
  expect(Avatar({ source: "file:///other.png" }).key).not.toBe(Avatar({ source: "file:///avatar.png" }).key);
});

test.each([["sm", 32], ["md", 48], ["lg", 64]] as const)(
  "keeps an unnamed %s Avatar decorative at %s layout units",
  (size, dimension) => {
    jest.mocked(useState).mockReturnValueOnce(["pending", jest.fn()]);
    const props = resolveElement(<Avatar loading size={size} />);
    expect(props).toMatchObject({
      accessible: false,
      accessibilityElementsHidden: true,
      importantForAccessibility: "no-hide-descendants",
      style: { width: dimension, height: dimension },
    });
    expect(props.accessibilityRole).toBeUndefined();
  }
);

test("Divider uses the token hairline and accepts caller spacing", () => {
  const props = resolveElement(<Divider accessibilityLabel="Fin de la sección" style={{ marginVertical: 8 }} />);
  expect(props).toMatchObject({ role: "separator", accessibilityLabel: "Fin de la sección", accessible: true });
  expect(props.style).toEqual([
    { alignSelf: "stretch", height: 0.5, backgroundColor: useTheme().component.divider.line },
    { marginVertical: 8 },
  ]);
  expect(resolveElement(<Divider />)).toMatchObject({
    accessible: false,
    accessibilityElementsHidden: true,
    importantForAccessibility: "no-hide-descendants",
  });
});

function childElements(props: ElementProps) {
  return Children.toArray(props.children).filter(isValidElement);
}

test("maps every canonical typography role to its static bundled face", () => {
  const aliases = {
    display: "VeciBricolage800", headingLg: "VeciBricolage800",
    headingMd: "VeciBricolage700", headingSm: "VeciBricolage700",
    body: "VeciManrope400", bodyStrong: "VeciManrope500", metadata: "VeciManrope400",
    control: "VeciManrope600", controlStrong: "VeciManrope700",
  };
  for (const [variant, alias] of Object.entries(aliases)) {
    const key = variant as keyof typeof aliases;
    const token = pilotTokenThemes.light.typography[key];
    jest.mocked(useContext).mockReturnValueOnce("ready");
    const props = resolveElement(<Text variant={key}>Änderungen · Español</Text>);
    const typography = (props.style as Record<string, unknown>[])[0];
    expect(typography).toMatchObject({ fontFamily: alias, fontSize: token.size, lineHeight: token.lineHeight });
    expect(typography).not.toHaveProperty("fontWeight");
    expect(props).not.toHaveProperty("allowFontScaling");
  }
});

test.each(["pending", "error"] as const)("retains system family and canonical weight on %s", (status) => {
  expect(fontStyle("Bricolage Grotesque", 800, status)).toEqual({ fontWeight: "800" });
  expect(fontStyle("Manrope", 600, status)).toEqual({ fontWeight: "600" });
  jest.mocked(useContext).mockReturnValueOnce(status);
  expect(resolveElement(<Text variant="control" />).style).toContainEqual(
    expect.objectContaining({ fontWeight: "600", lineHeight: 24 }),
  );
});

test("registers exactly the six local faces and exposes failure without blocking children", () => {
  jest.mocked(useFonts).mockReturnValueOnce([false, new Error("Unreadable local font")]);
  const child = <Text>Fallback</Text>;
  const provider = TypographyProvider({ children: child });
  expect(provider.props).toMatchObject({ value: "error", children: child });
  expect(useFonts).toHaveBeenCalledWith({
    VeciBricolage700: 1, VeciBricolage800: 1,
    VeciManrope400: 1, VeciManrope500: 1, VeciManrope600: 1, VeciManrope700: 1,
  });
});
