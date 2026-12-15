import { router } from "expo-router";
import type { OwnerBusiness } from "@ndrs92/contracts";
import DiscoveryCardBase from "../../discover/components/DiscoveryCardBase";
import { discoveryCategoryLabel } from "../../discover/discover.copy";
import { communityLocale } from "../../discover/communities/communityDiscover.copy";
import { Button } from "../../../shared/ui/primitives";
import { profileCopy } from "../../user/profile/profile.copy";

export default function MyBusinessCard({ item, onDelete }: { item: OwnerBusiness; onDelete: (id: string) => void }) {
  const copy = profileCopy();
  const category = discoveryCategoryLabel(item.category, communityLocale());
  return <DiscoveryCardBase type="business" title={item.name} image={item.images?.cover} secondaryImage={item.images?.profile}
    categoryLabel={category} metadata={[category]}
    onOpen={() => router.push({ pathname: "/business/[id]", params: { id: item._id } })}
    actions={<>
      <Button label={copy.editContent} variant="secondary" size="small"
        onPress={() => router.push({ pathname: "/business/CreateBusinessScreen", params: { id: item._id } })} />
      <Button label={copy.deleteContent} variant="ghost" size="small" onPress={() => onDelete(item._id)} />
      <Button label={copy.createEvent} variant="ghost" size="small"
        onPress={() => router.push({ pathname: "/(tabs)/create-event", params: { businessId: item._id } })} />
    </>} />;
}
