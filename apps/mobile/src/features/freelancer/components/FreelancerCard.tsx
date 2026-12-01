import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import type { PublicFreelancer } from "@ndrs92/contracts";

export default function FreelancerCard({ item }: { item: PublicFreelancer }) {
  return <Pressable style={styles.card} onPress={() => router.push({ pathname: "/freelancer/[slug]", params: { slug: item.slug } })} accessibilityRole="link">
    <Image source={{ uri: item.images.profile }} style={styles.image} />
    <View style={styles.content}><Text style={styles.name}>{item.displayName}</Text><Text style={styles.headline}>{item.headline}</Text><Text style={styles.meta}>{item.category.replaceAll("_", " ")} · {item.cityId}, {item.country}</Text></View>
  </Pressable>;
}

const styles = StyleSheet.create({ card: { backgroundColor: "#121826", borderRadius: 16, marginBottom: 14, overflow: "hidden" }, image: { width: "100%", height: 170 }, content: { padding: 14 }, name: { color: "white", fontSize: 17, fontWeight: "700" }, headline: { color: "#d1d5db", marginTop: 4 }, meta: { color: "#9ca3af", marginTop: 8, fontSize: 12 } });
