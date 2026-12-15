import Animated from "react-native-reanimated";
import { useNavigationScroll } from "../../src/shared/navigation/NavigationMotion";
import { useQuery } from "@tanstack/react-query";
import { ActivityIndicator, StatusBar, useColorScheme, View } from "react-native";
import { router } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFloatingTabBarScrollInset } from "../../src/shared/navigation/FloatingTabBar";
import { discoverCommunities } from "../../src/features/communities/communities.api";
import { useAuth } from "../../src/shared/context/AuthContext";
import { Button, Text, useTheme } from "../../src/shared/ui/primitives";
import DiscoveryCardBase from "../../src/features/discover/components/DiscoveryCardBase";
import { communityCopy, communityLocale } from "../../src/features/discover/communities/communityDiscover.copy";

const labels = {
  en: { title: "Communities", notifications: "Notifications" },
  es: { title: "Comunidades", notifications: "Notificaciones" },
  de: { title: "Communitys", notifications: "Benachrichtigungen" },
};

export default function CommunitiesScreen() {
  const onNavigationScroll = useNavigationScroll();
  const bottom = useFloatingTabBarScrollInset();
  const { token } = useAuth();
  const { color, space } = useTheme();
  const dark = useColorScheme() === "dark";
  const focused = useIsFocused();
  const locale = communityLocale();
  const copy = communityCopy[locale];
  const query = useQuery({ queryKey: ["communities-public-directory"], queryFn: discoverCommunities, staleTime: 60_000 });
  return <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: color.canvas }}>
    {focused && <StatusBar barStyle={dark ? "light-content" : "dark-content"} backgroundColor={color.canvas} />}
    <Animated.ScrollView onScroll={onNavigationScroll} scrollEventThrottle={16} contentContainerStyle={{ padding: space[16], paddingBottom: bottom, gap: space[12] }}>
      <Text variant="headingLg">{labels[locale].title}</Text>
      {token && <View style={{ alignSelf: "flex-start" }}><Button label={labels[locale].notifications} size="small"
        variant="secondary" onPress={() => router.push("/community/notifications")} /></View>}
      {query.isPending ? <ActivityIndicator color={color.action} accessibilityLabel={copy.loading} />
        : query.isError ? <><Text accessibilityRole="alert">{copy.failed}</Text>
          <Button label={copy.retry} onPress={() => void query.refetch()} /></>
        : !query.data?.length ? <Text>{copy.empty}</Text>
        : query.data.map(item => <DiscoveryCardBase key={item.id} type="community" title={item.name}
          image={item.images.cover} secondaryImage={item.images.profile}
          metadata={[[item.cityId, item.country].filter(Boolean).join(", ")]} details={[item.description]}
          onOpen={() => router.push({ pathname: "/community/[slug]", params: { slug: item.slug } })} />)}
    </Animated.ScrollView>
  </SafeAreaView>;
}
