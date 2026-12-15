import Animated from "react-native-reanimated";
import { useNavigationScroll } from "../../src/shared/navigation/NavigationMotion";
import { useState } from "react";
import { Alert, Keyboard, StatusBar, useColorScheme } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../../src/shared/context/AuthContext";
import { Button, Text, useTheme } from "../../src/shared/ui/primitives";
import { useFloatingTabBarScrollInset } from "../../src/shared/navigation/FloatingTabBar";
import { updateUser } from "../../src/features/user/api/user.api";
import { uploadProfileImage } from "../../src/features/user/service/upload.service";
import type { User } from "../../src/features/user/model/user.types";
import CitySelectorModal from "../../src/features/discover/components/CitySelectorModal";
import ProfileHeader, { type ProfileFields } from "../../src/features/user/profile/ProfileHeader";
import ProfileActions from "../../src/features/user/profile/ProfileActions";
import ManageContentSheet from "../../src/features/user/profile/ManageContentSheet";
import AccountSettings from "../../src/features/user/profile/AccountSettings";
import { profileCopy } from "../../src/features/user/profile/profile.copy";

export default function ProfileScreen() {
  const { user, setShowLoginModal } = useAuth();
  const { color, space } = useTheme();
  const copy = profileCopy();
  const dark = useColorScheme() === "dark";
  const focused = useIsFocused();
  const onNavigationScroll = useNavigationScroll();
  const bottom = useFloatingTabBarScrollInset();
  return <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: color.canvas }}>
    {focused && <StatusBar barStyle={dark ? "light-content" : "dark-content"} backgroundColor={color.canvas} />}
    <Animated.ScrollView onScroll={onNavigationScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      contentContainerStyle={{ padding: space[16], gap: space[16], paddingBottom: bottom }}>
      <Text variant="headingLg">{copy.profile}</Text>
      {user ? <SignedInProfile key={user.id} user={user} /> :
        <Button label={copy.login} onPress={() => setShowLoginModal(true)} />}
    </Animated.ScrollView>
  </SafeAreaView>;
}

function SignedInProfile({ user }: { user: User }) {
  const { token, setUser } = useAuth();
  const copy = profileCopy();
  const [form, setForm] = useState<ProfileFields | null>(null);
  const [cityPicker, setCityPicker] = useState(false);
  const [manage, setManage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function update(payload: Parameters<typeof updateUser>[0]) {
    const updated: User = await updateUser(payload);
    await persistUser(updated);
  }

  async function persistUser(updated: User) {
    setUser(updated);
    await AsyncStorage.setItem("user", JSON.stringify(updated));
  }

  async function save() {
    if (!form || !token || !form.name.trim()) return;
    Keyboard.dismiss();
    setSaving(true);
    try {
      const payload: Parameters<typeof updateUser>[0] = {};
      if (form.name.trim() !== user.name) payload.name = form.name.trim();
      if (form.cityId !== (user.cityId ?? "")) payload.cityId = form.cityId;
      if (form.bio.trim() !== (user.bio ?? "")) payload.bio = form.bio.trim();
      if (Object.keys(payload).length) await update(payload);
      setForm(null);
    } catch { Alert.alert(copy.failed); }
    finally { setSaving(false); }
  }

  async function changePhoto() {
    if (!token || uploading) return;
    setUploading(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return;
      const selection = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
      const uri = selection.canceled ? undefined : selection.assets[0]?.uri;
      if (!uri) return;
      await persistUser(await uploadProfileImage(uri, token));
    } catch { Alert.alert(copy.failed); }
    finally { setUploading(false); }
  }

  return <>
    <ProfileHeader user={user} form={form} saving={saving} uploading={uploading}
      edit={() => setForm({ name: user.name, cityId: user.cityId ?? "", bio: user.bio ?? "" })}
      cancel={() => { Keyboard.dismiss(); setForm(null); }}
      save={() => void save()} changePhoto={() => void changePhoto()}
      setField={(key, value) => setForm(previous => previous ? { ...previous, [key]: value } : previous)}
      selectCity={() => { Keyboard.dismiss(); setCityPicker(true); }} />
    {!form && <>
      <ProfileActions manage={() => setManage(true)} />
      <AccountSettings email={user.email} />
    </>}
    <ManageContentSheet visible={manage} dismiss={() => setManage(false)} />
    <CitySelectorModal visible={cityPicker} onClose={() => setCityPicker(false)}
      labels={{ title: copy.cityPrompt, search: copy.citySearch, empty: copy.emptyCities, close: copy.close }}
      onSelect={city => setForm(previous => previous ? { ...previous, cityId: city.name } : previous)} />
  </>;
}
