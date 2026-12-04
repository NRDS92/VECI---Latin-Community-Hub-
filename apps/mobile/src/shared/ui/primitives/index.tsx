import { getTheme } from "@veci/design-tokens/native";
import { Ionicons } from "@expo/vector-icons";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text as NativeText,
  useColorScheme,
  View,
  type PressableProps,
  type TextProps as NativeTextProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { fontStyle, useTypographyStatus } from "./typography";

export function useTheme() {
  return getTheme(useColorScheme());
}

type TextVariant = keyof ReturnType<typeof useTheme>["typography"];
type TextProps = NativeTextProps & {
  variant?: TextVariant;
  tone?: "default" | "muted";
};

export function Text({
  variant = "body",
  tone = variant === "metadata" ? "muted" : "default",
  accessibilityRole,
  style,
  ...props
}: TextProps) {
  const theme = useTheme();
  const { family, size, lineHeight, weight } = theme.typography[variant];
  const typographyStatus = useTypographyStatus();
  const heading = variant === "display" || variant.startsWith("heading");
  return (
    <NativeText
      {...props}
      accessibilityRole={accessibilityRole ?? (heading ? "header" : undefined)}
      style={[
        {
          color: tone === "muted" ? theme.color.muted : theme.color.text,
          fontSize: size,
          lineHeight,
          ...fontStyle(family, weight, typographyStatus),
        },
        style,
      ]}
    />
  );
}

type Variant = "primary" | "secondary" | "ghost";
type ActionProps = Pick<
  PressableProps,
  "onPress" | "disabled" | "testID" | "onLayout" | "accessibilityHint"
> & {
  variant?: Variant;
};
type ButtonProps = ActionProps & {
  label: string;
  size?: "small" | "medium" | "large";
  loading?: boolean;
  accessibilityLabel?: string;
};
type IconButtonProps = ActionProps & {
  accessibilityLabel: string;
  checked?: boolean;
  renderIcon: (color: string) => ReactNode;
};

const minimumTarget = Platform.OS === "android" ? 48 : 44;

type PressSurfaceProps = ActionProps & {
  accessibilityLabel: string;
  checked?: boolean;
  loading?: boolean;
  size?: ButtonProps["size"];
  renderContent: (color: string) => ReactNode;
};

function PressSurface({
  variant = "primary",
  size,
  loading = false,
  disabled = false,
  checked,
  onPress,
  renderContent,
  ...props
}: PressSurfaceProps) {
  const theme = useTheme();
  const tokens = theme.component.button[variant];
  const blocked = disabled || loading;
  const disabledTokens = theme.component.button.disabled;
  const color = blocked ? disabledTokens.text : tokens.text;
  const horizontal = { small: 12, medium: 16, large: 24 } as const;
  const vertical = { small: 8, medium: 12, large: 16 } as const;
  return (
    <Pressable
      {...props}
      accessibilityRole={checked === undefined ? "button" : "togglebutton"}
      accessibilityState={{ busy: loading, disabled: blocked, checked }}
      disabled={blocked}
      onPress={blocked ? undefined : onPress}
      style={({ pressed }) => ({
        minWidth: minimumTarget,
        minHeight: minimumTarget,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: theme.space[8],
        paddingHorizontal: size ? theme.space[horizontal[size]] : 0,
        paddingVertical: size ? theme.space[vertical[size]] : 0,
        borderRadius: theme.component.button.radius,
        borderWidth: 1,
        borderColor: !blocked && "border" in tokens ? tokens.border : "transparent",
        backgroundColor: blocked
          ? disabledTokens.fill
          : pressed || checked
            ? tokens.pressed
            : tokens.fill,
      })}
    >
      {renderContent(color)}
    </Pressable>
  );
}

export function Button({
  label,
  size = "medium",
  loading = false,
  accessibilityLabel = label,
  ...props
}: ButtonProps) {
  return (
    <PressSurface
      {...props}
      size={size}
      loading={loading}
      accessibilityLabel={accessibilityLabel}
      renderContent={(color) => (
        <>
          {loading && (
            <ActivityIndicator color={color} accessible={false} importantForAccessibility="no" />
          )}
          <Text variant="control" style={{ color, textAlign: "center", flexShrink: 1 }}>
            {label}
          </Text>
        </>
      )}
    />
  );
}

export function IconButton({ renderIcon, variant = "ghost", ...props }: IconButtonProps) {
  return (
    <PressSurface
      {...props}
      variant={variant}
      renderContent={(color) => <Decorative>{renderIcon(color)}</Decorative>}
    />
  );
}

function Decorative({ children }: { children: ReactNode }) {
  return (
    <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {children}
    </View>
  );
}

type BadgeProps = {
  label: string;
  tone?: "neutral" | "success" | "warning" | "error" | "info";
  size?: "sm" | "md";
  renderIcon?: (color: string) => ReactNode;
};

export function Badge({ label, tone = "neutral", size = "md", renderIcon }: BadgeProps) {
  const theme = useTheme();
  const badge = theme.component.badge;
  const color = badge.text[tone === "info" ? "information" : tone];

  return (
    <View
      style={{
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        maxWidth: "100%",
        backgroundColor: badge.fill,
        borderRadius: badge.radius,
        gap: theme.space[4],
        paddingHorizontal: theme.space[size === "sm" ? 8 : 12],
        paddingVertical: theme.space[size === "sm" ? 4 : 8],
      }}
    >
      {renderIcon && <Decorative>{renderIcon(color)}</Decorative>}
      <Text variant={size === "sm" ? "metadata" : "control"} style={{ color, flexShrink: 1 }}>
        {label}
      </Text>
    </View>
  );
}

type AvatarProps = {
  size?: "sm" | "md" | "lg";
  source?: string | number;
  initials?: string;
  accessibilityLabel?: string;
  loading?: boolean;
  onImageError?: () => void;
};

const avatarSizes = { sm: 32, md: 48, lg: 64 } as const;

export function Avatar(props: AvatarProps) {
  // Remount the image state when its source changes, including when a failed URI is replaced.
  return <AvatarFace key={props.source ?? "missing"} {...props} />;
}

function AvatarFace({
  size = "md",
  source,
  initials,
  accessibilityLabel,
  loading = false,
  onImageError,
}: AvatarProps) {
  const theme = useTheme();
  const avatar = theme.component.avatar;
  const dimension = theme.space[avatarSizes[size]];
  const [imageState, setImageState] = useState<"pending" | "ready" | "failed">("pending");
  const showImage = source !== undefined && imageState !== "failed";
  const busy = loading || (showImage && imageState === "pending");

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityLabel ? "image" : undefined}
      accessibilityState={accessibilityLabel ? { busy } : undefined}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? "yes" : "no-hide-descendants"}
      style={{
        width: dimension,
        height: dimension,
        borderRadius: avatar.radius,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: avatar.fill,
      }}
    >
      {(!showImage || busy) && (
        <Decorative>
          {busy ? (
            <ActivityIndicator size="small" color={avatar.text} />
          ) : initials ? (
            <Text variant={size === "sm" ? "metadata" : "controlStrong"} numberOfLines={1} adjustsFontSizeToFit style={{ color: avatar.text }}>
              {initials}
            </Text>
          ) : (
            <Ionicons name="person-outline" size={dimension / 2} color={avatar.text} />
          )}
        </Decorative>
      )}
      {showImage && (
        <Image
          source={typeof source === "string" ? { uri: source } : source}
          resizeMode="cover"
          fadeDuration={0}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[StyleSheet.absoluteFill, { width: dimension, height: dimension, opacity: busy ? 0 : 1 }]}
          onLoad={() => setImageState("ready")}
          onError={() => {
            setImageState("failed");
            onImageError?.();
          }}
        />
      )}
    </View>
  );
}

export function Divider({ accessibilityLabel, style }: {
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      role={accessibilityLabel ? "separator" : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? "yes" : "no-hide-descendants"}
      style={[{
        alignSelf: "stretch",
        height: StyleSheet.hairlineWidth,
        backgroundColor: theme.component.divider.line,
      }, style]}
    />
  );
}
