import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import type { PublicFreelancer } from "@ndrs92/contracts";
import FreelancerDetail from "../components/FreelancerDetail";
import { getPublicFreelancerBySlug } from "../api/freelancer.api";

export default function FreelancerDetailScreen() {
  const { slug: rawSlug } = useLocalSearchParams<{ slug: string | string[] }>();
  const slug = Array.isArray(rawSlug) ? rawSlug[0] : rawSlug;
  const [profile, setProfile] = useState<PublicFreelancer | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { let active = true; if (slug) getPublicFreelancerBySlug(slug).then((value) => { if (active) setProfile(value); }).catch(() => { if (active) setProfile(null); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [slug]);
  if (loading) return <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0B0F1A" }}><ActivityIndicator color="#FF7A00" /></View>;
  if (!profile) return <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0B0F1A" }}><Text style={{ color: "white" }}>Freelancer profile not found.</Text></View>;
  return <FreelancerDetail profile={profile} />;
}
