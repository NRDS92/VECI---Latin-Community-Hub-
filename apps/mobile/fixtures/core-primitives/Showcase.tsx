import { Ionicons } from "@expo/vector-icons";
import { tokenVersion } from "@veci/design-tokens/native";
import { useState } from "react";
import { getLoadedFonts, loadAsync } from "expo-font";
import { ScrollView, StatusBar, View, useColorScheme } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Avatar, Badge, Button, Divider, IconButton, Text, useTheme } from "../../src/shared/ui/primitives";

import { TypographyProvider, TypographyStatusContext, typographyAliases, useTypographyStatus } from "../../src/shared/ui/primitives/typography";

const labels = {
  en: {
    action: "Save changes", favorite: "Favorite", unavailable: "Favorite unavailable", loading: "Saving changes",
    badges: ["Neutral", "Success", "Warning", "Error", "Information"],
    avatars: ["Portrait of Ana", "Image loading", "Ana López", "Avatar unavailable", "Image failed"],
    separator: "End of avatar examples", reset: "Reset examples",
  },
  de: {
    action: "Änderungen speichern", favorite: "Favorit", unavailable: "Favorit nicht verfügbar", loading: "Änderungen werden gespeichert",
    badges: ["Neutral", "Erfolg", "Warnung", "Fehler", "Information"],
    avatars: ["Porträt von Ana", "Bild wird geladen", "Ana López", "Profilbild nicht verfügbar", "Bild konnte nicht geladen werden"],
    separator: "Ende der Profilbildbeispiele", reset: "Beispiele zurücksetzen",
  },
  es: {
    action: "Guardar cambios", favorite: "Favorito", unavailable: "Favorito no disponible", loading: "Guardando cambios",
    badges: ["Neutral", "Éxito", "Advertencia", "Error", "Información"],
    avatars: ["Retrato de Ana", "Cargando imagen", "Ana López", "Avatar no disponible", "No se pudo cargar la imagen"],
    separator: "Fin de los ejemplos de avatar", reset: "Restablecer ejemplos",
  },
};

const badgeTones = ["neutral", "success", "warning", "error", "info"] as const;
const bundledImage: number = require("./assets/avatar.png");
const missingImage = "file:///veci-fixture-image-does-not-exist.png";

export default function Showcase() {
  return <TypographyProvider><Examples /></TypographyProvider>;
}

function Examples() {
  const theme = useTheme();
  const mode = useColorScheme();
  const typography = useTypographyStatus();
  const [probe, setProbe] = useState<"idle" | "pending" | "rejected" | "unexpected">("idle");
  const availableFaces = typographyAliases.filter((alias) => getLoadedFonts().includes(alias)).length;
  const [language, setLanguage] = useState<keyof typeof labels>("en");
  const [favorite, setFavorite] = useState(false);
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const copy = labels[language];
  const row = { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: theme.space[8] } as const;

  async function checkFallback() {
    setProbe("pending");
    try {
      await loadAsync({ VeciMissingFixture: "file:///veci-fixture-font-does-not-exist.ttf" });
      setProbe("unexpected");
    } catch {
      setProbe("rejected");
    }
  }

  function activate() {
    setCount((value) => value + 1);
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.color.canvas }}>
        <StatusBar barStyle={mode === "dark" ? "light-content" : "dark-content"} />
        <ScrollView contentContainerStyle={{ padding: theme.space[16], gap: theme.space[12] }}>
          <Text variant="display">VECI</Text>
          <Text variant="headingMd">Core primitives</Text>
          <Text variant="metadata" testID="typography-metadata">{`Tokens ${tokenVersion} · ${mode ?? "light"}`}</Text>
          <Text variant="metadata" testID="typography-font-status">{`Fonts: ${typography} · ${availableFaces}/6`}</Text>
          <View style={row}>
            <Button testID="locale-en" label="English" variant="ghost" size="small" onPress={() => setLanguage("en")} />
            <Button testID="locale-de" label="Deutsch" variant="ghost" size="small" onPress={() => setLanguage("de")} />
            <Button testID="locale-es" label="Español" variant="ghost" size="small" onPress={() => setLanguage("es")} />
          </View>
          <View style={row}>
            <IconButton
              accessibilityLabel={copy.favorite}
              testID="favorite-active"
              checked={favorite}
              onPress={() => setFavorite((value) => !value)}
              onLayout={({ nativeEvent: { layout } }) => setTarget(`${layout.width} × ${layout.height}`)}
              renderIcon={(color) => (
                <Ionicons name={favorite ? "heart" : "heart-outline"} size={24} color={color} />
              )}
            />
            <IconButton
              accessibilityLabel={copy.reset}
              variant="secondary"
              onPress={() => { setCount(0); setFavorite(false); }}
              renderIcon={(color) => <Ionicons name="refresh" size={24} color={color} />}
            />
            <IconButton
              testID="favorite-disabled"
              accessibilityLabel={copy.unavailable}
              variant="primary"
              disabled
              renderIcon={(color) => <Ionicons name="heart-outline" size={24} color={color} />}
            />
            <Text variant="metadata">{`Target ${target} · Activations ${count}`}</Text>
          </View>
          <Text variant="headingSm">Badge</Text>
          <View style={row}>
            {badgeTones.map((tone, index) => (
              <Badge
                key={tone}
                label={copy.badges[index]}
                tone={tone}
                size={index % 2 === 0 ? "sm" : "md"}
                renderIcon={tone === "info" ? (color) => (
                  <Ionicons name="information-circle-outline" size={16} color={color} />
                ) : undefined}
              />
            ))}
          </View>
          <Divider />
          <Text variant="headingSm">Avatar</Text>
          <View style={row}>
            <Avatar size="lg" source={bundledImage} accessibilityLabel={copy.avatars[0]} />
            <Avatar size="md" loading accessibilityLabel={copy.avatars[1]} />
            <Avatar size="sm" initials="AL" accessibilityLabel={copy.avatars[2]} />
            <Avatar size="sm" />
            <Avatar
              size="md"
              source={missingImage}
              initials="AL"
              accessibilityLabel={copy.avatars[3]}
              onImageError={() => setImageFailed(true)}
            />
          </View>
          <Text variant="metadata">{imageFailed ? copy.avatars[4] : copy.avatars[1]}</Text>
          <Divider accessibilityLabel={copy.separator} />
          <Text variant="headingSm">Button and IconButton</Text>
          <Button label={copy.action} onPress={activate} />
          <Button label={copy.action} variant="secondary" size="large" onPress={activate} />
          <Button label={copy.action} variant="ghost" size="small" onPress={activate} />
          <Button label={copy.action} disabled onPress={activate} />
          <Button label={copy.loading} loading onPress={activate} />
          <Divider />
          <Text variant="headingLg">Type scale</Text>
          <Text variant="bodyStrong">Body strong</Text>
          <Text>Body</Text>
          <Text tone="muted">Muted body</Text>
          <Text variant="control">Control</Text>
          <Text variant="controlStrong">Control strong</Text>
          <Button testID="font-fallback-probe" label="Test font fallback" onPress={checkFallback} loading={probe === "pending"} />
          {probe === "rejected" && (
            <TypographyStatusContext.Provider value="error">
              <Text testID="font-fallback-result">Missing font rejected. System fallback readable.</Text>
            </TypographyStatusContext.Provider>
          )}
          {probe === "unexpected" && <Text>Missing font unexpectedly accepted.</Text>}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
