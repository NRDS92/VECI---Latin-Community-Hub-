import { router } from "expo-router";
import type { PublicFreelancer } from "@ndrs92/contracts";
import DiscoveryCardBase from "../../discover/components/DiscoveryCardBase";
import type { FloatingCardLabelMode } from "../../discover/components/FloatingCardLabel";
import { discoveryCategoryLabel } from "../../discover/discover.copy";
import { communityLocale } from "../../discover/communities/communityDiscover.copy";

export default function ProfessionalCard({ item, labelMode }: { item: PublicFreelancer; labelMode?: FloatingCardLabelMode }) {
  const category = discoveryCategoryLabel(item.category, communityLocale());
  return <DiscoveryCardBase type="professional" title={item.displayName} image={item.images.cover} secondaryImage={item.images.profile}
    labelMode={labelMode} categoryLabel={category} metadata={[category, item.cityId, item.country]}
    details={[item.headline]}
    onOpen={() => router.push({ pathname: "/freelancer/[slug]", params: { slug: item.slug } })} />;
}
