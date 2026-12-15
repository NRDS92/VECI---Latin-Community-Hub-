import { useState, type ReactNode } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text, useTheme } from "../../../shared/ui/primitives";
import FloatingCardLabel, { type FloatingCardLabelMode } from "./FloatingCardLabel";
import { communityLocale } from "../communities/communityDiscover.copy";

const favoriteCopy = {
  en: ["Add to favorites", "Remove from favorites"],
  es: ["Añadir a favoritos", "Quitar de favoritos"],
  de: ["Zu Favoriten hinzufügen", "Aus Favoriten entfernen"],
};

type Props = {
  type: "event" | "business" | "professional" | "community";
  title: string;
  metadata: (string | undefined)[];
  details?: (string | undefined)[];
  image?: string;
  secondaryImage?: string;
  categoryLabel?: string;
  labelMode?: FloatingCardLabelMode | false;
  onOpen?: () => void;
  actions?: ReactNode;
  favorite?: { selected: boolean; toggle: () => void };
};

function CardCover({ image, secondaryImage }: Pick<Props, "image" | "secondaryImage">) {
  const { color } = useTheme();
  const [failed, setFailed] = useState<string>();
  const [settled, setSettled] = useState<string>();
  const uri = image && failed !== image ? image : secondaryImage;
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const showing = Boolean(uri && !fallbackFailed);
  return (
    <View style={{ aspectRatio: 16 / 9, backgroundColor: color.canvas, alignItems: "center", justifyContent: "center" }}>
      {showing ? (
        <Image key={uri} source={{ uri }} resizeMode="cover" style={StyleSheet.absoluteFill}
          accessible={false} onLoad={() => setSettled(uri)} onError={() => {
            if (uri === image && secondaryImage && secondaryImage !== image) setFailed(uri);
            else setFallbackFailed(true);
          }} />
      ) : <Ionicons name="image-outline" size={28} color={color.muted} />}
      {showing && settled !== uri && <ActivityIndicator color={color.muted} />}
    </View>
  );
}

export default function DiscoveryCardBase({
  type, title, metadata, details = [], image, secondaryImage, categoryLabel,
  labelMode = "type", onOpen, favorite, actions,
}: Props) {
  const { color, radius, space } = useTheme();
  const locale = communityLocale();
  const meta = metadata.filter(Boolean).join(" · ");
  const detail = details.filter(Boolean).join(" · ");
  const card = (
    <View style={{ borderRadius: radius.lg, backgroundColor: color.surface,
      borderWidth: 1, borderColor: color.interactiveBorder, overflow: "hidden" }}>
      <Pressable onPress={onOpen} disabled={!onOpen} accessibilityRole={onOpen ? "link" : undefined}>
        <CardCover key={JSON.stringify([image, secondaryImage])} image={image} secondaryImage={secondaryImage} />
        <View style={{ padding: space[12], gap: space[4] }}>
          <Text variant="headingSm" numberOfLines={2}>{title}</Text>
          {!!meta && <Text variant="metadata" numberOfLines={2}>{meta}</Text>}
          {!!detail && <Text variant="metadata" numberOfLines={3}>{detail}</Text>}
        </View>
      </Pressable>
      {actions && <View style={{ paddingHorizontal: space[12], paddingBottom: space[12],
        flexDirection: "row", flexWrap: "wrap", gap: space[4] }}>{actions}</View>}
      {favorite && <Pressable onPress={favorite.toggle} accessibilityRole="button"
        accessibilityLabel={favoriteCopy[locale][favorite.selected ? 1 : 0]}
        accessibilityState={{ selected: favorite.selected }}
        style={{ position: "absolute", right: space[8], top: space[8], width: 44, height: 44,
          borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: color.surface }}>
        <Ionicons name={favorite.selected ? "heart" : "heart-outline"} size={22} color={color.action} />
      </Pressable>}
    </View>
  );

  return (
    <View style={{ marginBottom: space[12] }}>
      {labelMode ? <FloatingCardLabel type={type} locale={locale} mode={labelMode} categoryLabel={categoryLabel}>
        {card}
      </FloatingCardLabel> : card}
    </View>
  );
}
