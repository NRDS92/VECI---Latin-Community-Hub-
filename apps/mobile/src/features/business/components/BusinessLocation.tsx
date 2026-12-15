import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { PublicBusiness } from "@ndrs92/contracts";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import { EventImage } from "../../events/components/EventDetailMedia";
import { EventSection, openEventLink } from "../../events/components/EventDetailSections";
import { eventCoordinates, staticMapPreview } from "../../events/screens/eventDetail.model";
import { businessCopy } from "../businessDetail.copy";
import { businessDirections } from "../businessLocation";

export default function BusinessLocation({ business }: { business: PublicBusiness }) {
  const copy = businessCopy();
  const point = eventCoordinates({ coordinates: business.coordinates });
  const address = business.address?.trim();
  const directions = businessDirections(point, address);
  const preview = point && staticMapPreview(point);
  if (!directions) return null;
  return <EventSection title={copy.location}>
    {preview && <BusinessMapPreview uri={preview} open={() => openEventLink(directions, copy.failed)} />}
    {!!address && <Text>{address}</Text>}
    {!preview && <Button label={copy.directions} onPress={() => openEventLink(directions, copy.failed)} variant="secondary" size="small" />}
  </EventSection>;
}

function BusinessMapPreview({ uri, open }: { uri: string; open: () => void }) {
  const { color, radius, space } = useTheme();
  const copy = businessCopy();
  return <Pressable accessibilityRole="link" accessibilityLabel={copy.directions} onPress={open}
    style={{ aspectRatio: 2, borderRadius: radius.md, overflow: "hidden", backgroundColor: color.surface }}>
    <EventImage key={uri} uri={uri} />
    <View pointerEvents="none" style={{ position: "absolute", bottom: space[8], right: space[8],
      flexDirection: "row", alignItems: "center", gap: space[4], backgroundColor: color.surface,
      borderRadius: radius.md, padding: space[8] }}>
      <Text variant="metadata">Google Maps</Text>
      <Ionicons name="open-outline" color={color.action} size={15} />
    </View>
  </Pressable>;
}
