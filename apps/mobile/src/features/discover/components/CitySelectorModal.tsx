import { useState } from "react";
import { FlatList, Modal, Pressable, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { germanyCities } from "../../../shared/data/germanCities";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect: (city: (typeof germanyCities)[number]) => void;
  labels?: { title: string; search: string; empty: string; close: string };
};

export default function CitySelectorModal({ visible, onClose, onSelect, labels = {
  title: "Select City", search: "Search cities", empty: "No matching cities", close: "Close",
} }: Props) {
  const [search, setSearch] = useState("");
  const { color, radius, space } = useTheme();
  const matches = germanyCities.filter(city => city.name.toLowerCase().includes(search.trim().toLowerCase()));
  function close() { setSearch(""); onClose(); }
  return <Modal visible={visible} animationType="slide" onRequestClose={close}>
    <SafeAreaView style={{ flex: 1, backgroundColor: color.canvas, padding: space[16], gap: space[8] }}>
      <Text variant="headingMd">{labels.title}</Text>
      <TextInput value={search} onChangeText={setSearch} accessibilityLabel={labels.search}
        placeholder={labels.search} placeholderTextColor={color.muted}
        style={{ color: color.text, backgroundColor: color.surface, minHeight: 48, padding: space[12], borderRadius: radius.md }} />
      <FlatList data={matches} keyExtractor={city => city.name} keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text variant="metadata">{labels.empty}</Text>}
        renderItem={({ item }) => <Pressable accessibilityRole="button" onPress={() => { onSelect(item); close(); }}
          style={{ minHeight: 48, justifyContent: "center", borderBottomWidth: 1, borderBottomColor: color.divider }}>
          <Text>{item.name}</Text>
        </Pressable>} />
      <Button label={labels.close} variant="secondary" onPress={close} />
    </SafeAreaView>
  </Modal>;
}
