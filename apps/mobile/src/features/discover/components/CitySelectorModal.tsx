import React, { useState, useMemo } from "react";
import {
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { germanyCities } from "../../../shared/data/germanCities";

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect: (city: {
    name: string;
    lat: number;
    lng: number;
  }) => void;
};

export default function CitySelectorModal({
  visible,
  onClose,
  onSelect,
}: Props) {
  const [search, setSearch] = useState("");

  // 🔥 FILTER PRO (rápido + eficiente)
  const filteredCities = useMemo(() => {
    if (!search) return germanyCities;

    return germanyCities.filter((c) =>
      c.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [search]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: "#0B0F1A", padding: 20 }}>
        
        {/* HEADER */}
        <Text accessibilityRole="header" style={{ color: "#fff", fontSize: 18, marginBottom: 12 }}>
          Select City
        </Text>

        {/* 🔍 SEARCH */}
        <TextInput
          accessibilityLabel="Search cities"
          value={search}
          onChangeText={setSearch}
          placeholder="Search city..."
          placeholderTextColor="#9ca3af"
          style={{
            backgroundColor: "#121826",
            color: "#fff",
            padding: 12,
            borderRadius: 12,
            marginBottom: 16,
          }}
        />

        {/* LIST */}
        <FlatList
          data={filteredCities}
          keyExtractor={(item) => item.name}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Text style={{ color: "#9ca3af" }}>No matching cities</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => {
                onSelect(item);
                onClose();
              }}
              style={{
                paddingVertical: 14,
                borderBottomWidth: 0.5,
                borderBottomColor: "#1f2937",
              }}
            >
              <Text style={{ color: "#fff", fontSize: 16 }}>
                {item.name}
              </Text>
            </TouchableOpacity>
          )}
        />

        {/* CLOSE */}
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onClose}
          style={{ minHeight: 48, justifyContent: "center" }}
        >
          <Text style={{ color: "#FF7A00" }}>
            Close
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    </Modal>
  );
}