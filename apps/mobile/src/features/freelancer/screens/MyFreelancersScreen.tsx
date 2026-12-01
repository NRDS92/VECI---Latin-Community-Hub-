import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import type { OwnerFreelancer } from "@ndrs92/contracts";
import { getMyFreelancers } from "../api/freelancer.api";
import { useAuth } from "../../../shared/context/AuthContext";

export default function MyFreelancersScreen() {
  const { token, setShowLoginModal } = useAuth();
  const [items, setItems] = useState<OwnerFreelancer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = () => { if (!token) { setLoading(false); return; } setLoading(true); getMyFreelancers().then(setItems).catch(() => setError("Could not load your profiles.")).finally(() => setLoading(false)); };
  useEffect(refresh, [token]);
  if (!token) return <View style={styles.center}><Text style={styles.text}>Log in to manage your Freelancer profiles.</Text><TouchableOpacity style={styles.button} onPress={() => setShowLoginModal(true)}><Text style={styles.text}>Log in</Text></TouchableOpacity></View>;
  return <View style={styles.container}><Text style={styles.title}>My Freelancer profiles</Text>{loading ? <ActivityIndicator color="#FF7A00" /> : error ? <Text style={styles.error}>{error}</Text> : items.length ? <FlatList data={items} keyExtractor={(item) => item.id} renderItem={({ item }) => <TouchableOpacity onPress={() => router.push({ pathname: "/freelancer/edit/[id]", params: { id: item.id } })} style={styles.row}><Text style={styles.name}>{item.displayName}</Text><Text style={styles.meta}>{item.cityId}, {item.country} · {item.moderationStatus}</Text><Text style={styles.action}>Edit profile</Text></TouchableOpacity>} /> : <Text style={styles.text}>You have no Freelancer profile yet.</Text>}<TouchableOpacity style={styles.button} onPress={() => router.push("/freelancer/create")}><Text style={styles.text}>Create Freelancer profile</Text></TouchableOpacity></View>;
}
const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: "#0B0F1A", padding: 18, paddingTop: 54 }, center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, backgroundColor: "#0B0F1A", padding: 24 }, title: { color: "white", fontSize: 24, fontWeight: "700", marginBottom: 18 }, row: { backgroundColor: "#121826", borderRadius: 12, padding: 16, marginBottom: 12 }, name: { color: "white", fontWeight: "700", fontSize: 16 }, meta: { color: "#9ca3af", marginTop: 5 }, action: { color: "#fdba74", marginTop: 10, fontWeight: "600" }, text: { color: "white" }, error: { color: "#fca5a5" }, button: { backgroundColor: "#FF7A00", alignItems: "center", padding: 14, borderRadius: 10, marginTop: 18 } });
