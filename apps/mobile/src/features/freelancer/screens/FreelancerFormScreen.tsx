import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { CreateFreelancerRequestSchema, UpdateFreelancerRequestSchema, type FreelancerCategory, type FreelancerServiceMode, type OwnerFreelancer } from "@ndrs92/contracts";
import { useAuth } from "../../../shared/context/AuthContext";
import { uploadImage } from "../../../shared/services/uploadService";
import { createFreelancer, getFreelancerById, updateFreelancer } from "../api/freelancer.api";

const categories: FreelancerCategory[] = ["home_services", "repair", "design_creative", "beauty_wellness", "photography", "education_tutoring", "translation", "gardening", "crafts_products", "pet_care", "childcare", "consulting", "other"];
const modes: FreelancerServiceMode[] = ["online", "at_home", "mobile", "on_site"];
const split = (value: string) => value.split(/[,\n]/).map((item) => item.trim()).filter(Boolean);

export default function FreelancerFormScreen() {
  const { id: rawId } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const { token, setShowLoginModal } = useAuth();
  const [profile, setProfile] = useState<OwnerFreelancer | null>(null);
  const [values, setValues] = useState({ displayName: "", headline: "", description: "", category: "other" as FreelancerCategory, services: "", specialties: "", languages: "", cityId: "", country: "", serviceArea: "", serviceModes: [] as FreelancerServiceMode[], image: "", cover: "", website: "", instagram: "", whatsapp: "", email: "" });
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id || !token) { setLoading(false); return; }
    let active = true;
    getFreelancerById(id).then((data) => {
      if (!active) return;
      setProfile(data);
      setValues({ displayName: data.displayName, headline: data.headline, description: data.description, category: data.category, services: data.services.join(", "), specialties: data.specialties.join(", "), languages: data.languages.join(", "), cityId: data.cityId, country: data.country, serviceArea: data.serviceArea.join(", "), serviceModes: data.serviceModes, image: data.images.profile, cover: data.images.cover ?? "", website: data.contact.website ?? "", instagram: data.contact.instagram ?? "", whatsapp: data.contact.whatsapp ?? "", email: data.contact.email ?? "" });
    }).catch(() => setError("Could not load this Freelancer profile. Check your access and try again.")).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, token]);

  const field = (key: keyof typeof values, label: string, multiline = false) => <View style={styles.field} key={key}><Text style={styles.label}>{label}</Text><TextInput value={typeof values[key] === "string" ? values[key] as string : ""} onChangeText={(value) => setValues((old) => ({ ...old, [key]: value }))} multiline={multiline} style={[styles.input, multiline && styles.multiline]} placeholderTextColor="#9ca3af" /></View>;
  const chooseImage = async (target: "image" | "cover") => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
    const uri = result.canceled ? undefined : result.assets[0]?.uri;
    if (!uri) return;
    if (!token) { setShowLoginModal(true); return; }
    setUploading(true);
    try { const uploaded = await uploadImage(uri, token); setValues((old) => ({ ...old, [target]: uploaded.url ?? uploaded })); }
    catch { setError("Image upload failed. Try again."); }
    finally { setUploading(false); }
  };
  const submit = async () => {
    if (!token) { setShowLoginModal(true); return; }
    const raw = { displayName: values.displayName, headline: values.headline, description: values.description, category: values.category, services: split(values.services), specialties: split(values.specialties), languages: split(values.languages), cityId: values.cityId, country: values.country, serviceArea: split(values.serviceArea), serviceModes: values.serviceModes, images: { profile: values.image, ...(values.cover ? { cover: values.cover } : {}) }, contact: Object.fromEntries(Object.entries({ website: values.website, instagram: values.instagram, whatsapp: values.whatsapp, email: values.email }).filter(([, value]) => value.trim()).map(([key, value]) => [key, value.trim()])) };
    const parsed = id ? UpdateFreelancerRequestSchema.safeParse({ ...raw, images: { ...raw.images, ...(values.cover ? {} : { cover: null }) }, contact: { website: values.website.trim() || null, instagram: values.instagram.trim() || null, whatsapp: values.whatsapp.trim() || null, email: values.email.trim() || null } }) : CreateFreelancerRequestSchema.safeParse(raw);
    if (!parsed.success) { setError("Check required fields, contact details and profile image."); return; }
    setSaving(true); setError("");
    try {
      const saved = id ? await updateFreelancer(id, parsed.data as Parameters<typeof updateFreelancer>[1]) : await createFreelancer(parsed.data as Parameters<typeof createFreelancer>[0]);
      if (id) { Alert.alert("Profile updated", "Your changes were saved. The profile will return to moderation before being public."); router.replace("/freelancer/my"); }
      else { Alert.alert("Profile submitted", `This profile is pending VECI moderation. Reference: ${saved.id}`, [{ text: "OK", onPress: () => router.replace("/freelancer/my") }]); }
    } catch (submitError) { setError(axiosStatus(submitError) === 409 ? "The free plan allows one Freelancer profile per user." : "Could not save the profile. Check your connection and try again."); }
    finally { setSaving(false); }
  };

  if (!token) return <View style={styles.center}><Text style={styles.text}>Log in to create or manage a Freelancer profile.</Text><TouchableOpacity style={styles.button} onPress={() => setShowLoginModal(true)}><Text style={styles.buttonText}>Log in</Text></TouchableOpacity></View>;
  if (loading) return <View style={styles.center}><ActivityIndicator color="#FF7A00" /></View>;
  if (id && !profile && error) return <View style={styles.center}><Text style={styles.error}>{error}</Text></View>;

  return <ScrollView style={styles.container} contentContainerStyle={styles.content}><Text style={styles.title}>{id ? "Edit Freelancer profile" : "Create Freelancer profile"}</Text>{field("displayName", "Name")}{field("headline", "Professional headline")}{field("description", "About your work", true)}<Text style={styles.label}>Category</Text><ScrollView horizontal>{categories.map((category) => <TouchableOpacity key={category} style={[styles.chip, values.category === category && styles.chipActive]} onPress={() => setValues((old) => ({ ...old, category }))}><Text style={styles.text}>{category.replaceAll("_", " ")}</Text></TouchableOpacity>)}</ScrollView>{field("services", "Services (comma separated)", true)}{field("specialties", "Specialties (comma separated)", true)}{field("languages", "Languages (comma separated)")}{field("cityId", "City")}{field("country", "Country")}{field("serviceArea", "Service area (comma separated)", true)}<Text style={styles.label}>Service modes</Text><View style={styles.modeRow}>{modes.map((mode) => <TouchableOpacity key={mode} style={[styles.chip, values.serviceModes.includes(mode) && styles.chipActive]} onPress={() => setValues((old) => ({ ...old, serviceModes: old.serviceModes.includes(mode) ? old.serviceModes.filter((item) => item !== mode) : [...old.serviceModes, mode] }))}><Text style={styles.text}>{mode.replaceAll("_", " ")}</Text></TouchableOpacity>)}</View><Text style={styles.label}>Profile image (required)</Text>{values.image ? <Image source={{ uri: values.image }} style={styles.preview} /> : null}<TouchableOpacity style={styles.secondary} disabled={uploading} onPress={() => void chooseImage("image")}><Text style={styles.text}>{uploading ? "Uploading…" : "Choose profile image"}</Text></TouchableOpacity><Text style={styles.label}>Cover image (optional)</Text>{values.cover ? <Image source={{ uri: values.cover }} style={styles.preview} /> : null}<TouchableOpacity style={styles.secondary} disabled={uploading} onPress={() => void chooseImage("cover")}><Text style={styles.text}>Choose cover image</Text></TouchableOpacity>{field("website", "Website (optional)")}{field("instagram", "Instagram (optional)")}{field("whatsapp", "WhatsApp (optional)")}{field("email", "Public email (optional)")}{error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}<TouchableOpacity style={styles.button} disabled={saving || uploading} onPress={() => void submit()}><Text style={styles.buttonText}>{saving ? "Saving…" : id ? "Save changes" : "Submit for review"}</Text></TouchableOpacity></ScrollView>;
}

function axiosStatus(error: unknown) { return typeof error === "object" && error && "response" in error ? (error as { response?: { status?: number } }).response?.status : undefined; }
const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: "#0B0F1A" }, content: { padding: 18, gap: 14, paddingBottom: 110 }, center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 16, backgroundColor: "#0B0F1A", padding: 24 }, title: { color: "white", fontSize: 24, fontWeight: "700", marginBottom: 8 }, field: { gap: 6 }, label: { color: "#e5e7eb", fontSize: 14, fontWeight: "600", marginTop: 5 }, input: { borderColor: "#374151", borderWidth: 1, borderRadius: 10, color: "white", padding: 12, minHeight: 46 }, multiline: { minHeight: 90, textAlignVertical: "top" }, modeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 }, chip: { borderColor: "#374151", borderWidth: 1, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 12, marginRight: 6 }, chipActive: { backgroundColor: "#7c2d12", borderColor: "#FF7A00" }, text: { color: "white" }, preview: { width: "100%", height: 180, borderRadius: 12 }, secondary: { alignItems: "center", padding: 12, borderRadius: 10, borderWidth: 1, borderColor: "#4b5563" }, button: { backgroundColor: "#FF7A00", borderRadius: 12, alignItems: "center", padding: 15, marginTop: 8 }, buttonText: { color: "white", fontWeight: "700" }, error: { color: "#fca5a5" } });
