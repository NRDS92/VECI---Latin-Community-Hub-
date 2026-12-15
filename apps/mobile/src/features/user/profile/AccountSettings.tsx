import { useState } from "react";
import { Alert, View } from "react-native";
import { router } from "expo-router";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import { useAuth } from "../../../shared/context/AuthContext";
import { deleteAccount } from "../api/user.api";
import { profileCopy } from "./profile.copy";

export default function AccountSettings({ email }: { email: string }) {
  const { logout } = useAuth();
  const { space } = useTheme();
  const copy = profileCopy();
  const [busy, setBusy] = useState(false);

  function confirm(remove: boolean) {
    const title = remove ? copy.delete : copy.logout;
    Alert.alert(title, remove ? copy.deleteConfirm : copy.logoutConfirm, [
      { text: copy.cancel, style: "cancel" },
      { text: title, style: "destructive", onPress: () => void execute(remove) },
    ]);
  }
  async function execute(remove: boolean) {
    setBusy(true);
    try {
      if (remove) await deleteAccount();
      await logout();
      router.replace("/");
    } catch { Alert.alert(copy.failed); }
    finally { setBusy(false); }
  }

  return <View style={{ gap: space[8] }}>
    <Text variant="headingSm">{copy.accounts}</Text>
    {!!email && <View><Text variant="metadata">{copy.email}</Text><Text selectable>{email}</Text></View>}
    <View style={{ alignItems: "flex-start" }}>
      <Button label={copy.logout} variant="ghost" size="small" onPress={() => confirm(false)} disabled={busy} />
      <Button label={copy.delete} variant="ghost" size="small" onPress={() => confirm(true)} disabled={busy} />
    </View>
  </View>;
}
