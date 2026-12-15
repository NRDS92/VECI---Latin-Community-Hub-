import { Image, View } from "react-native";
import { router } from "expo-router";
import type { MembershipRequest, PublicCommunityFoundation } from "@ndrs92/contracts";
import { Button, Text, useTheme } from "../../shared/ui/primitives";
import { communityDetailCopy } from "./community-detail.copy";
import { communityPermissions } from "./community-detail.model";

export default function CommunityHeader({ community, membership, count, checking, error, joining, join, retry }: {
  community: PublicCommunityFoundation; membership?: MembershipRequest; count: number;
  checking: boolean; error: boolean; joining: boolean; join: () => void; retry: () => void;
}) {
  const { space, radius, color } = useTheme();
  const copy = communityDetailCopy();
  const { member, manager } = communityPermissions(membership);
  const image = community.images.cover ?? community.images.profile;
  const status = membership?.status;
  const label = member ? (membership?.role === "owner" ? copy.owner : manager ? copy.admin : copy.member)
    : status === "pending" ? copy.pending : status === "banned" ? copy.banned : status === "rejected" ? copy.rejected : undefined;
  return <View style={{ gap: space[8] }}>
    {!!image && <Image source={{ uri: image }} resizeMode="cover" style={{
      width: "100%", aspectRatio: 16 / 9, borderRadius: radius.lg, backgroundColor: color.surface,
    }} />}
    <Text variant="headingMd" accessibilityRole="header">{community.name}</Text>
    <Text variant="metadata">{community.cityId}, {community.country} · {count} {count === 1 ? copy.member.toLowerCase() : copy.members.toLowerCase()}</Text>
    {!!label && <Text variant="controlStrong">{label}</Text>}
    {checking ? <Text accessibilityLiveRegion="polite">{copy.loading}</Text> : error ? (
      <Button label={copy.retry} onPress={retry} variant="secondary" size="small" />
    ) : !member && status !== "pending" && status !== "banned" ? (
      <Button label={copy.join} onPress={join} loading={joining} size="small" />
    ) : null}
    {manager && <Button label={copy.manage} variant="secondary" size="small"
      onPress={() => router.push({ pathname: "/community/manage/[id]", params: { id: community.id } })} />}
  </View>;
}
