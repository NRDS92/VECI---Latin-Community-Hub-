import { router } from "expo-router";
import type { PublicCommunityDiscoverImageCard } from "@ndrs92/contracts";
import DiscoveryCardBase from "../components/DiscoveryCardBase";
import type { FloatingCardLabelMode } from "../components/FloatingCardLabel";
import { communityCategoryLabels, communityLocale, communityScopeLabels } from "./communityDiscover.copy";
import { communityDiscoverPath, communityDisplayLocation } from "./useCommunityDiscover";

const memberLabels = {
  en: ["member", "members"], es: ["miembro", "miembros"], de: ["Mitglied", "Mitglieder"],
};

export default function CommunityCard({ item, labelMode, memberCount }: {
  item: PublicCommunityDiscoverImageCard; labelMode?: FloatingCardLabelMode; memberCount?: number;
}) {
  const locale = communityLocale();
  const location = communityDisplayLocation(item);
  const scope = item.geographicScope && communityScopeLabels[item.geographicScope.kind][locale];
  const category = item.categoryId && communityCategoryLabels[item.categoryId][locale];
  const members = memberCount === undefined ? undefined
    : `${memberCount.toLocaleString(locale)} ${memberLabels[locale][memberCount === 1 ? 0 : 1]}`;
  return <DiscoveryCardBase type="community" title={item.name} image={item.imageUrl}
    labelMode={labelMode} categoryLabel={category} metadata={[location ?? scope, category, members]}
    details={[item.summary]} onOpen={() => router.push(communityDiscoverPath(item.slug))} />;
}
