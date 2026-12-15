import { useId, useState } from "react";
import { Alert, Keyboard, ScrollView, StatusBar, useColorScheme, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Button, Text, useTheme } from "../../shared/ui/primitives";
import { useAuth } from "../../shared/context/AuthContext";
import { useFloatingTabBarScrollInset } from "../../shared/navigation/FloatingTabBar";
import CommunityHeader from "./CommunityHeader";
import CommunityTabs, { type CommunityTab } from "./CommunityTabs";
import CommunityWall from "./CommunityWall";
import CommunityAbout from "./CommunityAbout";
import CommunityEvents from "./CommunityEvents";
import { getCommunityMembershipProfile, getPublicCommunityBySlug, requestCommunityMembership } from "./communities.api";
import { communityDetailCopy } from "./community-detail.copy";
import { communityPermissions } from "./community-detail.model";

export default function CommunityDetailScreen({ slug }: { slug?: string }) {
  const { token, setShowLoginModal } = useAuth();
  const session = useId();
  const focused = useIsFocused();
  const dark = useColorScheme() === "dark";
  const copy = communityDetailCopy();
  const { color, space } = useTheme();
  const bottomPadding = useFloatingTabBarScrollInset();
  const client = useQueryClient();
  const [active, setActive] = useState<CommunityTab>("wall");
  const [visited, setVisited] = useState({ wall: true, about: false, events: false });

  const detail = useQuery({ queryKey: ["community-profile", slug], staleTime: 60_000,
    enabled: Boolean(slug), queryFn: () => getPublicCommunityBySlug(slug!), retry: false });
  const community = detail.data;
  const membershipKey = ["community-membership-profile", session, community?.id];
  const membership = useQuery({ queryKey: membershipKey, enabled: Boolean(community && token), gcTime: 0, staleTime: 60_000,
    queryFn: () => getCommunityMembershipProfile(community!.id), retry: false });
  const join = useMutation({
    mutationFn: requestCommunityMembership,
    onSuccess: async () => {
      await membership.refetch();
      await client.invalidateQueries({ queryKey: ["community-profile", slug] });
    },
    onError: () => Alert.alert(copy.saveFailed),
  });
  const authStatus = isAxiosError(membership.error) ? membership.error.response?.status : undefined;
  const allowed = token && !membership.isError ? membership.data?.membership : undefined;
  const { member, manager } = communityPermissions(allowed);
  const membershipFailed = Boolean(token && membership.isError);
  const checking = Boolean(token && membership.isPending);
  const profile = membershipFailed ? undefined : membership.data;

  function select(tab: CommunityTab) {
    if (tab === active) return;
    Keyboard.dismiss();
    setActive(tab);
    setVisited(previous => previous[tab] ? previous : { ...previous, [tab]: true });
  }

  return <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: color.canvas }}>
    {focused && <StatusBar barStyle={dark ? "light-content" : "dark-content"} backgroundColor={color.canvas} />}
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{
      paddingHorizontal: space[16], paddingBottom: bottomPadding, gap: space[12],
    }}>
      <View style={{ alignItems: "flex-start" }}>
        <Button label={copy.back} variant="ghost" size="small" onPress={() => router.canGoBack() ? router.back() : router.replace("/")} />
      </View>
      {community ? <>
        <CommunityHeader community={community} membership={allowed} count={profile?.memberCount ?? community.memberCount}
          checking={checking} error={membershipFailed} joining={join.isPending}
          retry={() => authStatus === 401 ? setShowLoginModal(true) : void membership.refetch()}
          join={() => token ? join.mutate(community.id) : setShowLoginModal(true)} />
        <CommunityTabs active={active} select={select} />
        <View style={{ display: active === "wall" ? "flex" : "none" }}>
          <CommunityWall id={community.id} member={member} manager={manager} session={session}
            checking={checking} membershipFailed={membershipFailed} />
        </View>
        {visited.about && <View style={{ display: active === "about" ? "flex" : "none" }}>
          <CommunityAbout community={community} manager={manager} session={session} policy={profile?.policy}
            memberCount={profile?.memberCount ?? community.memberCount} />
        </View>}
        {visited.events && <View style={{ display: active === "events" ? "flex" : "none" }}>
          <CommunityEvents id={community.id} manager={manager} session={session} />
        </View>}
      </> : <View style={{ gap: space[8] }}>
        <Text accessibilityLiveRegion="polite">{slug && detail.isPending ? copy.loading : copy.unavailable}</Text>
        {detail.isError && <Button label={copy.retry} size="small" onPress={() => void detail.refetch()} />}
      </View>}
    </ScrollView>
  </SafeAreaView>;
}
