import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import type { OwnerFreelancer } from "@ndrs92/contracts";
import { deleteFreelancer, getMyFreelancers } from "../api/freelancer.api";
import { useAuth } from "../../../shared/context/AuthContext";

export default function MyFreelancersScreen() {
  const { token, setShowLoginModal } = useAuth();
  const [items, setItems] = useState<OwnerFreelancer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const deletingRef = useRef<string | null>(null);

  const refresh = () => {
    if (!token) { setLoading(false); return; }
    setLoading(true);
    setError("");
    getMyFreelancers().then(setItems).catch(() => setError("Could not load your profiles.")).finally(() => setLoading(false));
  };
  useEffect(refresh, [token]);

  const confirmDelete = (id: string, displayName: string) => {
    Alert.alert(
      "Delete Freelancer profile?",
      `Permanently delete ${displayName} and remove it from public discovery? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => { void (async () => {
            if (deletingRef.current) return;
            deletingRef.current = id;
            setDeletingId(id);
            try {
              await deleteFreelancer(id);
              setItems((current) => current.filter((item) => item.id !== id));
              setError("");
              Alert.alert("Freelancer deleted", "Your profile is no longer available publicly.", [
                { text: "Create another", onPress: () => router.push("/freelancer/create") },
                { text: "OK", style: "cancel" },
              ]);
            } catch (cause) {
              const status = (cause as { response?: { status?: number } })?.response?.status;
              const message = status === 401 ? "Your session expired. Log in again." : status === 403 ? "You are not allowed to delete this profile." : status === 404 ? "This profile no longer exists. Refresh your list." : "Could not delete the profile. Check your connection and try again.";
              setError(message);
            } finally {
              deletingRef.current = null;
              setDeletingId(null);
            }
          })(); },
        },
      ],
    );
  };

  if (!token) return <View style={styles.center}><Text style={styles.text}>Log in to manage your Freelancer profiles.</Text><TouchableOpacity style={styles.button} onPress={() => setShowLoginModal(true)}><Text style={styles.text}>Log in</Text></TouchableOpacity></View>;
  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Freelancer profiles</Text>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {loading ? <ActivityIndicator color="#FF7A00" /> : items.length ? (
        <FlatList data={items} keyExtractor={(item) => item.id} renderItem={({ item }) => (
          <View style={styles.row}>
            <TouchableOpacity accessibilityRole="button" onPress={() => router.push({ pathname: "/freelancer/edit/[id]", params: { id: item.id } })} style={styles.rowMain}>
              <Text style={styles.name}>{item.displayName}</Text>
              <Text style={styles.meta}>{item.cityId}, {item.country} · {item.moderationStatus}</Text>
              <Text style={styles.action}>Edit profile</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: deletingId === item.id }} disabled={deletingId === item.id} onPress={() => confirmDelete(item.id, item.displayName)} style={styles.deleteButton}>
              <Text style={styles.deleteText}>{deletingId === item.id ? "Deleting…" : "Delete"}</Text>
            </TouchableOpacity>
          </View>
        )} />
      ) : <Text style={styles.text}>You have no Freelancer profile yet.</Text>}
      <TouchableOpacity style={styles.button} onPress={() => router.push("/freelancer/create")}><Text style={styles.text}>Create Freelancer profile</Text></TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0F1A", padding: 18, paddingTop: 54 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, backgroundColor: "#0B0F1A", padding: 24 },
  title: { color: "white", fontSize: 24, fontWeight: "700", marginBottom: 18 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, backgroundColor: "#121826", borderRadius: 12, padding: 16, marginBottom: 12 },
  rowMain: { flex: 1 },
  name: { color: "white", fontWeight: "700", fontSize: 16 },
  meta: { color: "#9ca3af", marginTop: 5 },
  action: { color: "#fdba74", marginTop: 10, fontWeight: "600" },
  deleteButton: { borderWidth: 1, borderColor: "#ef4444", borderRadius: 8, paddingVertical: 9, paddingHorizontal: 12 },
  deleteText: { color: "#fca5a5", fontWeight: "600" },
  text: { color: "white" },
  error: { color: "#fca5a5", marginBottom: 12 },
  button: { backgroundColor: "#FF7A00", alignItems: "center", padding: 14, borderRadius: 10, marginTop: 18 },
});
