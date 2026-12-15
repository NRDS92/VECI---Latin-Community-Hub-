import { View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import type { PublicCommunityFoundation } from "@ndrs92/contracts";
import { Button, Text, useTheme } from "../../shared/ui/primitives";
import { discoveryCategoryLabel } from "../discover/discover.copy";
import { communityCategoryLabels, communityLocale, communityScopeLabels } from "../discover/communities/communityDiscover.copy";
import { listManagedCommunityMembers } from "./communities.api";
import { communityDetailCopy } from "./community-detail.copy";

export default function CommunityAbout({ community, manager, session, policy, memberCount }: {
  community: PublicCommunityFoundation; manager: boolean; session: string; policy?: "open" | "approval"; memberCount: number;
}) {
  const { space } = useTheme();
  const copy = communityDetailCopy();
  const locale = communityLocale();
  const managers = useQuery({ queryKey: ["community-admins", session, community.id], gcTime: 0, staleTime: 60_000,
    enabled: manager, retry: false, queryFn: () => listManagedCommunityMembers(community.id) });
  const admins = managers.data?.filter(item => item.status === "active" && (item.role === "owner" || item.role === "admin"));
  const category = community.categoryId && (
    communityCategoryLabels[community.categoryId as keyof typeof communityCategoryLabels]?.[locale]
      ?? discoveryCategoryLabel(community.categoryId, locale)
  );
  const scope = community.geographicScope && communityScopeLabels[community.geographicScope.kind][locale];
  const rows = [
    [copy.location, [community.cityId, community.country].filter(Boolean).join(", ")],
    [copy.category, category],
    [copy.scope, scope],
    [copy.membership, [
      memberCount.toLocaleString(locale) + " " + (memberCount === 1 ? copy.member : copy.members),
      policy && copy[policy],
    ].filter(Boolean).join(" · ")],
    [copy.interests, community.interests.join(" · ")],
  ];
  return <View style={{ gap: space[12] }}>
    {!!community.description && <Text>{community.description}</Text>}
    {rows.map(([label, value]) => value ? <View key={label} style={{ gap: space[4] }}>
      <Text variant="controlStrong">{label}</Text><Text>{value}</Text>
    </View> : null)}
    {manager && <View style={{ gap: space[4] }}>
      <Text variant="controlStrong">{copy.administrators}</Text>
      {managers.isPending ? <Text>{copy.loading}</Text> : managers.isError
        ? <Button label={copy.retry} onPress={() => void managers.refetch()} variant="secondary" size="small" />
        : admins?.length ? admins.map(item => <Text key={item.userId}>{item.name} · {item.role === "owner" ? copy.owner : copy.admin}</Text>)
        : <Text>{copy.noInfo}</Text>}
    </View>}
  </View>;
}
