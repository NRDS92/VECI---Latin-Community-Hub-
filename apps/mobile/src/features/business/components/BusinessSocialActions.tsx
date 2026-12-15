import { useId, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { ActivityIndicator, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import { useAuth } from "../../../shared/context/AuthContext";
import { getBusinessFollow, setBusinessFollow } from "../api/businessEngagement.api";
import { businessCopy } from "../businessDetail.copy";

export default function BusinessSocialActions({ id, slug }: { id: string; slug: string }) {
  const { token, user, setShowLoginModal } = useAuth();
  const { space } = useTheme();
  const copy = businessCopy();
  return <View style={{ gap: space[4], alignSelf: "flex-start" }}>
    {token ? <SignedInFollow key={user?.id ?? id} id={id} slug={slug} /> :
      <FollowButton label={copy.follow} accessibilityLabel={copy.signIn} onPress={() => setShowLoginModal(true)} />}
  </View>;
}

function SignedInFollow({ id, slug }: { id: string; slug: string }) {
  const session = useId();
  const { setShowLoginModal } = useAuth();
  const client = useQueryClient();
  const copy = businessCopy();
  const lock = useRef(false);
  const [countFailed, setCountFailed] = useState(false);
  const key = ["business-follow", id, session];
  const status = useQuery({ queryKey: key, queryFn: () => getBusinessFollow(id), gcTime: 0, retry: false });
  const action = useMutation({
    mutationFn: (following: boolean) => setBusinessFollow(id, following),
    onSuccess: async result => {
      client.setQueryData(key, result);
      try {
        await client.invalidateQueries({ queryKey: ["public-business", slug], exact: true }, { throwOnError: true });
        setCountFailed(false);
      } catch { setCountFailed(true); }
    },
    onSettled: () => { lock.current = false; },
  });
  const following = status.data?.isFollowing;
  return <>
    {status.isError ? <>
      <Text accessibilityRole="alert">{copy.statusFailed}</Text>
      <Button label={copy.retry} variant="secondary" size="small" onPress={() => {
        if (isAxiosError(status.error) && status.error.response?.status === 401) setShowLoginModal(true);
        else void status.refetch();
      }} />
    </> : <FollowButton label={following ? copy.following : copy.follow}
      accessibilityLabel={following ? copy.unfollow : copy.follow} following={following}
      loading={action.isPending || status.isLoading} disabled={following === undefined || status.isFetching}
      onPress={() => {
        if (lock.current || following === undefined) return;
        lock.current = true;
        action.mutate(!following);
      }} />}
    {action.isError && <Text accessibilityRole="alert">{copy.failed}</Text>}
    {countFailed && <Text accessibilityRole="alert">{copy.updatedCountFailed}</Text>}
  </>;
}

function FollowButton({ label, accessibilityLabel, onPress, following, loading, disabled }: {
  label: string; accessibilityLabel: string; onPress: () => void;
  following?: boolean; loading?: boolean; disabled?: boolean;
}) {
  const { component, radius, space } = useTheme();
  const colors = component.button[following ? "secondary" : "primary"];
  const blocked = Boolean(loading || disabled);
  const palette = blocked ? component.button.disabled : colors;
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel}
    accessibilityState={{ selected: following, busy: Boolean(loading), disabled: blocked }}
    disabled={blocked} onPress={onPress}
    style={({ pressed }) => ({
      alignSelf: "flex-start", minHeight: 44, flexDirection: "row", alignItems: "center",
      paddingHorizontal: space[12], gap: space[8], borderRadius: radius.md,
      backgroundColor: pressed && !blocked ? colors.pressed : palette.fill,
    })}>
    {loading ? <ActivityIndicator size="small" color={palette.text} />
      : <Ionicons name={following ? "person-outline" : "person-add-outline"} size={17} color={palette.text} />}
    <Text variant="controlStrong" style={{ color: palette.text, flexShrink: 1 }}>{label}</Text>
  </Pressable>;
}
