import { useState } from "react";
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text, useTheme } from "../../../shared/ui/primitives";
import type { EventDetailCopy } from "../screens/eventDetail.copy";

type Icon = keyof typeof Ionicons.glyphMap;

export function EventImage({ uri, fit = "cover" }: { uri?: string; fit?: "cover" | "contain" }) {
  const { color } = useTheme();
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  return <View style={[StyleSheet.absoluteFill, {
    backgroundColor: color.surface, alignItems: "center", justifyContent: "center",
  }]}>
    {uri && status !== "failed" ? <Image source={{ uri }} resizeMode={fit} style={StyleSheet.absoluteFill}
      accessible={false} onLoad={() => setStatus("ready")} onError={() => setStatus("failed")} />
      : <Ionicons name="image-outline" size={28} color={color.muted} />}
    {uri && status === "loading" && <ActivityIndicator color={color.action} />}
  </View>;
}

function OverlayAction({ icon, label, onPress, selected }: {
  icon: Icon; label: string; onPress: () => void; selected?: boolean;
}) {
  const { color } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}
    onPress={onPress} style={({ pressed }) => ({
      width: 48, height: 48, borderRadius: 24, opacity: pressed ? 0.8 : 1,
      backgroundColor: color.surface, alignItems: "center", justifyContent: "center",
    })}>
    <Ionicons name={icon} size={22} color={selected ? color.action : color.text} />
  </Pressable>;
}

export function EventHero({ image, top, copy, back, share, favorite, onFavorite }: {
  image?: string; top: number; copy: Pick<EventDetailCopy, "back" | "share"> & Partial<Pick<EventDetailCopy, "favorite" | "unfavorite">>; back: () => void; share: () => void;
  favorite?: boolean; onFavorite?: () => void;
}) {
  const { space } = useTheme();
  return <View style={{ width: "100%", aspectRatio: 16 / 10, minHeight: top + 120 }}>
    <EventImage key={image} uri={image} />
    <View pointerEvents="box-none" style={{ position: "absolute", left: space[16], right: space[16],
      top: top + space[8], flexDirection: "row", justifyContent: "space-between" }}>
      <OverlayAction icon="arrow-back" label={copy.back} onPress={back} />
      <OverlayAction icon="share-social-outline" label={copy.share} onPress={share} />
    </View>
    {onFavorite && copy.favorite && copy.unfavorite && <View style={{ position: "absolute", bottom: space[12], right: space[16] }}>
      <OverlayAction icon={favorite ? "heart" : "heart-outline"} label={favorite ? copy.unfavorite : copy.favorite}
        onPress={onFavorite} selected={favorite} />
    </View>}
  </View>;
}

export function EventGallery({ images, copy }: { images: string[]; copy: Pick<EventDetailCopy, "gallery" | "image" | "close"> & { previous?: string; next?: string } }) {
  const { color, radius, space } = useTheme();
  const [selected, setSelected] = useState<number>();
  const preview = selected === undefined ? undefined : images[selected];
  if (!images.length) return null;
  const rows = Array.from({ length: Math.ceil(images.length / 3) }, (_, index) => images.slice(index * 3, index * 3 + 3));
  return <View style={{ gap: space[8] }}>
    <Text variant="headingSm">{copy.gallery}</Text>
    {rows.map((row, index) => <View key={row[0]} style={{ flexDirection: "row", gap: space[8] }}>
      {row.map((uri, column) => <Pressable key={uri} onPress={() => setSelected(index * 3 + column)} accessibilityRole="imagebutton"
        accessibilityLabel={copy.image + " " + (index * 3 + column + 1)}
        style={{ flex: 1, aspectRatio: 1, borderRadius: radius.md, overflow: "hidden" }}>
        <EventImage uri={uri} />
      </Pressable>)}
      {Array.from({ length: 3 - row.length }, (_, column) => <View key={column} style={{ flex: 1 }} />)}
    </View>)}
    <Modal visible={Boolean(preview)} statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={() => setSelected(undefined)}>
      <SafeAreaView style={{ flex: 1, backgroundColor: color.canvas }} accessibilityViewIsModal>
        <EventImage key={preview} uri={preview} fit="contain" />
        <View style={{ alignSelf: "flex-end", margin: space[12] }}>
          <OverlayAction icon="close" label={copy.close} onPress={() => setSelected(undefined)} />
        </View>
        {selected !== undefined && images.length > 1 && <View style={{ marginTop: "auto", margin: space[12],
          flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          {selected > 0 && copy.previous ? <OverlayAction icon="chevron-back" label={copy.previous} onPress={() => setSelected(selected - 1)} /> : <View style={{ width: 48 }} />}
          <Text variant="controlStrong" style={{ backgroundColor: color.surface, padding: space[8], borderRadius: radius.md }}>{selected + 1} / {images.length}</Text>
          {selected < images.length - 1 && copy.next ? <OverlayAction icon="chevron-forward" label={copy.next} onPress={() => setSelected(selected + 1)} /> : <View style={{ width: 48 }} />}
        </View>}
      </SafeAreaView>
    </Modal>
  </View>;
}
