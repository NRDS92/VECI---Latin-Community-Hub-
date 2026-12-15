import { ActivityIndicator, Alert, FlatList, StatusBar, useColorScheme, View } from "react-native";
import { router } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Text, useTheme } from "../../src/shared/ui/primitives";
import { useMyBusinesses, useDeleteBusiness } from "../../src/features/business/hooks/useCreateBusiness";
import OwnerCard from "../../src/features/business/components/MyBusinnessCard";
import { profileCopy } from "../../src/features/user/profile/profile.copy";
import { useAuth } from "../../src/shared/context/AuthContext";

export default function MyBusinessContentScreen() {
  const { user, token, setShowLoginModal } = useAuth();
  const { color, space } = useTheme();
  const copy = profileCopy();
  const focused = useIsFocused();
  const dark = useColorScheme() === "dark";
  return <SafeAreaView style={{ flex: 1, backgroundColor: color.canvas }}>
    {focused && <StatusBar barStyle={dark ? "light-content" : "dark-content"} backgroundColor={color.canvas} />}
    <View style={{ padding: space[16], gap: space[8], alignItems: "flex-start" }}>
      <Button label={copy.back} variant="ghost" size="small"
        onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)/profile")} />
      <Text variant="headingMd">{copy.myBusinesses}</Text>
    </View>
    {user && token ? <OwnedList key={user.id} accountId={user.id} /> : <Button label={copy.login} onPress={() => setShowLoginModal(true)} />}
  </SafeAreaView>;
}

function OwnedList({ accountId }: { accountId: string }) {
  const { color, space } = useTheme();
  const copy = profileCopy();
  const query = useMyBusinesses(accountId);
  const removal = useDeleteBusiness();

  return <FlatList data={query.data ?? []} keyExtractor={item => item._id}
    contentContainerStyle={{ paddingHorizontal: space[16], paddingBottom: space[16], gap: space[8] }}
    refreshing={query.isRefetching} onRefresh={() => void query.refetch()}
    ListEmptyComponent={query.isPending ? <ActivityIndicator color={color.action} accessibilityLabel={copy.loading} />
      : query.isError ? <><Text accessibilityRole="alert">{copy.failed}</Text>
        <Button label={copy.retry} onPress={() => void query.refetch()} /></>
      : <Text>{copy.emptyContent}</Text>}
    renderItem={({ item }) => <OwnerCard item={item} onDelete={id => Alert.alert(copy.deleteContent, copy.confirmContent, [
      { text: copy.cancel, style: "cancel" },
      { text: copy.deleteContent, style: "destructive", onPress: () => {
        if (!removal.isPending) removal.mutate(id, { onError: () => Alert.alert(copy.failed) });
      } },
    ])} />} />;
}
