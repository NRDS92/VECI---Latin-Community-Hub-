import { ActivityIndicator, Alert, FlatList, StatusBar, useColorScheme, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteFreelancer, getMyFreelancers } from "../api/freelancer.api";
import { useAuth } from "../../../shared/context/AuthContext";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import DiscoveryCardBase from "../../discover/components/DiscoveryCardBase";
import { discoveryCategoryLabel } from "../../discover/discover.copy";
import { communityLocale } from "../../discover/communities/communityDiscover.copy";
import { profileCopy } from "../../user/profile/profile.copy";

export default function MyFreelancersScreen() {
  const { user, token, setShowLoginModal } = useAuth();
  const { color, space } = useTheme();
  const copy = profileCopy();
  const locale = communityLocale();
  const focused = useIsFocused();
  const dark = useColorScheme() === "dark";
  const client = useQueryClient();
  const enabled = Boolean(user && token);
  const key = ["my-professional-profiles", user?.id];
  const query = useQuery({ queryKey: key, queryFn: getMyFreelancers, enabled, gcTime: 0, retry: false });
  const remove = useMutation({ mutationFn: deleteFreelancer, onError: () => Alert.alert(copy.failed),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key });
      await client.invalidateQueries({ queryKey: ["professional-create-eligibility", user?.id] });
    } });

  return <SafeAreaView style={{ flex: 1, backgroundColor: color.canvas }}>
    {focused && <StatusBar barStyle={dark ? "light-content" : "dark-content"} backgroundColor={color.canvas} />}
    <View style={{ padding: space[16], gap: space[8], alignItems: "flex-start" }}>
      <Button label={copy.back} variant="ghost" size="small"
        onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)/profile")} />
      <Text variant="headingMd">{copy.myProfessional}</Text>
    </View>
    {!enabled ? <Button label={copy.login} onPress={() => setShowLoginModal(true)} /> : (
      <FlatList data={query.data ?? []} keyExtractor={item => item.id}
        contentContainerStyle={{ paddingHorizontal: space[16], paddingBottom: space[16], gap: space[8] }}
        refreshing={query.isRefetching} onRefresh={() => void query.refetch()}
        ListEmptyComponent={query.isPending ? <ActivityIndicator color={color.action} accessibilityLabel={copy.loading} />
          : query.isError ? <><Text accessibilityRole="alert">{copy.failed}</Text>
            <Button label={copy.retry} onPress={() => void query.refetch()} /></>
          : <><Text>{copy.emptyContent}</Text>
            <Button label={copy.createProfessional} onPress={() => router.push("/freelancer/create")} /></>}
        renderItem={({ item }) => {
          const edit = () => router.push({ pathname: "/freelancer/edit/[id]", params: { id: item.id } });
          const category = discoveryCategoryLabel(item.category, locale);
          const status = item.moderationStatus === "pending" ? copy.pending
            : item.moderationStatus === "rejected" ? copy.rejected : copy.approved;
          return <DiscoveryCardBase type="professional" title={item.displayName} image={item.images.cover}
            secondaryImage={item.images.profile} categoryLabel={category}
            metadata={[item.cityId, item.country, status]} details={[item.headline]} onOpen={edit}
            actions={<><Button label={copy.editContent} variant="secondary" size="small" onPress={edit} />
              <Button label={copy.deleteContent} variant="ghost" size="small" disabled={remove.isPending}
                onPress={() => Alert.alert(copy.deleteContent, copy.confirmContent, [
                  { text: copy.cancel, style: "cancel" },
                  { text: copy.deleteContent, style: "destructive", onPress: () => remove.mutate(item.id) },
                ])} /></>} />;
        }} />
    )}
  </SafeAreaView>;
}
