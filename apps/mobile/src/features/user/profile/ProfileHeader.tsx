import { Pressable, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Avatar, Button, IconButton, Text, useTheme } from "../../../shared/ui/primitives";
import type { User } from "../model/user.types";
import { profileCopy } from "./profile.copy";

export type ProfileFields = { name: string; cityId: string; bio: string };

export default function ProfileHeader({ user, form, setField, edit, cancel, save, changePhoto, selectCity, saving, uploading }: {
  user: User; form: ProfileFields | null;
  setField: (key: keyof ProfileFields, value: string) => void; edit: () => void; cancel: () => void; save: () => void;
  changePhoto: () => void; selectCity: () => void; saving: boolean; uploading: boolean;
}) {
  const { color, radius, space } = useTheme();
  const copy = profileCopy();
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const inputStyle = { color: color.text, backgroundColor: color.canvas, padding: space[12],
    minHeight: 48, borderRadius: radius.md, borderWidth: 1, borderColor: color.interactiveBorder };
  return <View style={{ padding: space[16], borderRadius: radius.lg, backgroundColor: color.surface, gap: space[12] }}>
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: space[12] }}>
      <Pressable onPress={changePhoto} accessibilityRole="button" accessibilityLabel={copy.photo}
        accessibilityState={{ busy: uploading, disabled: uploading || saving }} disabled={uploading || saving}>
        <Avatar source={user.profileImage?.trim() || undefined} initials={initials} size="lg" loading={uploading} />
        <View pointerEvents="none" style={{ position: "absolute", bottom: 0, right: 0, width: 23, height: 23,
          borderRadius: radius.full, alignItems: "center", justifyContent: "center", backgroundColor: color.action }}>
          <Ionicons name="camera-outline" size={14} color={color.onAction} />
        </View>
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text variant="headingMd" accessibilityRole="header">{user.name}</Text>
        {!!user.cityId && <View style={{ flexDirection: "row", alignItems: "center", gap: space[4] }}>
          <Ionicons name="location-outline" size={15} color={color.muted} />
          <Text variant="metadata" style={{ flexShrink: 1 }}>{user.cityId}</Text>
        </View>}
      </View>
      {!form && <IconButton accessibilityLabel={copy.edit} onPress={edit}
        renderIcon={tint => <Ionicons name="create-outline" color={tint} size={22} />} />}
    </View>
    {form ? <>
      <View style={{ gap: space[4] }}>
        <Text variant="controlStrong">{copy.name}</Text>
        <TextInput accessibilityLabel={copy.name} value={form.name} maxLength={100} style={inputStyle} onChangeText={value => setField("name", value)} />
      </View>
      <View style={{ gap: space[4] }}>
        <Text variant="controlStrong">{copy.city}</Text>
        <Pressable accessibilityRole="button" onPress={selectCity} style={inputStyle}>
          <Text>{form.cityId || copy.cityPrompt}</Text>
        </Pressable>
      </View>
      <View style={{ gap: space[4] }}>
        <Text variant="controlStrong">{copy.bio}</Text>
        <TextInput accessibilityLabel={copy.bio} value={form.bio} maxLength={500} onChangeText={value => setField("bio", value)} multiline
          style={[inputStyle, { minHeight: 80, textAlignVertical: "top" }]} />
      </View>
      <Button label={copy.save} onPress={save} loading={saving} disabled={uploading || !form.name.trim()} />
      <Button label={copy.cancel} variant="ghost" onPress={cancel} disabled={saving} />
    </> : !!user.bio?.trim() && <Text>{user.bio}</Text>}
  </View>;
}
