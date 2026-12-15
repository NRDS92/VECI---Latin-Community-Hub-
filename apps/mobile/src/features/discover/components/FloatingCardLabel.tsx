import type { ReactNode } from "react";
import { View, useWindowDimensions } from "react-native";
import { Text, useTheme } from "../../../shared/ui/primitives";
import { contentTypes, type ContentType } from "../../../shared/ui/contentTypes";
import type { DiscoveryLocale } from "../discover.copy";

const contentLabels = {
  event: { en: "Event", es: "Evento", de: "Veranstaltung" },
  business: { en: "Business", es: "Negocio", de: "Unternehmen" },
  professional: { en: "Professional", es: "Profesional", de: "Fachkraft" },
  community: { en: "Community", es: "Comunidad", de: "Community" },
};

export type FloatingCardLabelMode = "type" | "category";

type Props = {
  children: ReactNode;
  type: ContentType;
  locale: DiscoveryLocale;
  categoryLabel?: string;
  variant?: ContentType;
  mode?: FloatingCardLabelMode;
};

export default function FloatingCardLabel({
  children, type, locale, categoryLabel, variant = type, mode = "type",
}: Props) {
  const { space } = useTheme();
  const { fontScale } = useWindowDimensions();
  const height = Math.ceil(13 * fontScale) + space[4] + 2;
  const colors = contentTypes[variant];
  const label = (mode === "category" && categoryLabel?.trim()) || contentLabels[type][locale];

  // Keep the entire label inside the measured list item, outside the card's clipping boundary.
  return (
    <View style={{ paddingTop: height / 2 }}>
      {children}
      <View pointerEvents="none" style={{
        position: "absolute",
        top: 0,
        left: space[12],
        right: space[12],
        height,
        alignItems: "flex-start",
      }}>
        <View style={{
          height,
          maxWidth: "100%",
          paddingHorizontal: space[8],
          borderRadius: space[4],
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: colors.background,
        }}>
          <Text variant="metadata" numberOfLines={1} accessibilityLabel={label}
            style={{ color: colors.text, fontSize: 11, lineHeight: 13, fontWeight: "600", includeFontPadding: false }}>
            {label}
          </Text>
        </View>
      </View>
    </View>
  );
}
