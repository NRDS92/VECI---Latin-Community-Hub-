import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, ScrollView, StatusBar, useColorScheme, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getMyCommunities } from "../../src/features/communities/communities.api";
import { useAuth } from "../../src/shared/context/AuthContext";
import { Button, Text, useTheme } from "../../src/shared/ui/primitives";
import DiscoveryCardBase from "../../src/features/discover/components/DiscoveryCardBase";
import { profileCopy } from "../../src/features/user/profile/profile.copy";
import { groupMyCommunities } from "../../src/features/communities/myCommunities";

export default function MyCommunitiesScreen() {
  const { user, token, setShowLoginModal } = useAuth();
  const { color, space } = useTheme();
  const dark = useColorScheme() === "dark";
  const focused = useIsFocused();
  const copy = profileCopy();
  const query = useQuery({ queryKey: ["my-communities", user?.id], queryFn: getMyCommunities,
    enabled: Boolean(user && token), gcTime: 0, retry: false });
  const groups = groupMyCommunities(query.data ?? []);

  return <SafeAreaView style={{ flex: 1, backgroundColor: color.canvas }}>
    {focused && <StatusBar barStyle={dark ? "light-content" : "dark-content"} backgroundColor={color.canvas} />}
    <ScrollView contentContainerStyle={{ padding: space[16], gap: space[12] }}>
      <View style={{ alignSelf: "flex-start" }}>
        <Button label={copy.back} variant="ghost" size="small"
          onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)/profile")} />
      </View>
      <Text variant="headingLg">{copy.myCommunities}</Text>
      {!user || !token ? <Button label={copy.login} onPress={() => setShowLoginModal(true)} />
        : query.isPending ? <ActivityIndicator color={color.action} accessibilityLabel={copy.loading} />
        : query.isError ? <><Text accessibilityRole="alert">{copy.failed}</Text>
          <Button label={copy.retry} onPress={() => void query.refetch()} /></>
        : !query.data?.length ? <Text>{copy.emptyCommunities}</Text>
        : groups.map(({ group, items }) => items.length ? <View key={group} style={{ gap: space[8] }}>
          <Text variant="headingSm">{copy[group]}</Text>
          {items.map(item => {
            const chief = item.membershipRole === "owner" || item.membershipRole === "admin";
            const manage = chief && item.membershipStatus === "active";
            return <DiscoveryCardBase key={item.id} type="community" title={item.name}
              image={item.images.cover} secondaryImage={item.images.profile}
              metadata={[[item.cityId, item.country].filter(Boolean).join(", "),
                item.membershipStatus === "active" ? undefined : copy[item.membershipStatus]]}
              details={[item.description]} onOpen={() => router.push({ pathname: "/community/[slug]", params: { slug: item.slug } })}
              actions={manage && <Button label={copy.manageCommunity} size="small" variant="secondary"
                onPress={() => router.push({ pathname: "/community/manage/[id]", params: { id: item.id } })} />} />;
          })}
        </View> : null)}
    </ScrollView>
  </SafeAreaView>;
}
