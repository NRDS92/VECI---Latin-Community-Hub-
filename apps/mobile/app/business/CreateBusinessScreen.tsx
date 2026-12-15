import { useLocalSearchParams, router } from "expo-router";
import { isAxiosError } from "axios";
import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StatusBar, useColorScheme, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../src/shared/context/AuthContext";
import { Button, IconButton, Text, useTheme } from "../../src/shared/ui/primitives";
import BusinessForm from "../../src/features/business/components/BusinessForm";
import { useBusiness } from "../../src/features/business/hooks/useCreateBusiness";
import { useBusinessFormCopy } from "../../src/features/business/business-form.copy";

export default function CreateBusinessScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const businessId = Array.isArray(id) ? id[0] : id;
  const { token, user, setShowLoginModal } = useAuth();
  const { color, space } = useTheme();
  const copy = useBusinessFormCopy();
  const dark = useColorScheme() === "dark";
  // Existing sessions refreshed through GET /users/me may contain Mongo's _id.
  const ownerId = user?.id ?? (user as { _id?: string } | null)?._id;
  const accountId = token && typeof ownerId === "string" && ownerId ? ownerId : undefined;

  return <SafeAreaView style={{ flex: 1, backgroundColor: color.canvas }}>
    <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={{ padding: space[16], gap: space[16] }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space[8] }}>
          <IconButton accessibilityLabel={copy.close} renderIcon={tint => <Ionicons name="arrow-back" size={24} color={tint} />}
            onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)")} />
          <Text variant="headingLg" style={{ flex: 1 }}>{businessId ? copy.edit : copy.create}</Text>
        </View>
        {!accountId ? <><Text>{copy.expired}</Text><Button label={copy.signIn} onPress={() => setShowLoginModal(true)} /></>
          : businessId ? <EditBusiness key={accountId + ":" + businessId} id={businessId} accountId={accountId} />
          : <BusinessForm key={accountId} />}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function EditBusiness({ id, accountId }: { id: string; accountId: string }) {
  const query = useBusiness(id, accountId);
  const copy = useBusinessFormCopy();
  const { color } = useTheme();
  const { setShowLoginModal } = useAuth();
  if (query.isPending) return <ActivityIndicator color={color.action} accessibilityLabel={copy.edit} />;
  const status = isAxiosError(query.error) ? query.error.response?.status : undefined;
  if (!query.data || status === 401 || status === 403 || status === 404) {
    return <>
      <Text accessibilityRole="alert">{status === 401 ? copy.expired : status === 403 ? copy.denied : status === 404 ? copy.absent : copy.loadFailed}</Text>
      {status === 401 ? <Button label={copy.signIn} onPress={() => setShowLoginModal(true)} />
        : status !== 403 && status !== 404 ? <Button label={copy.retry} onPress={() => void query.refetch()} /> : null}
    </>;
  }
  return <BusinessForm business={query.data} />;
}
