import { router } from "expo-router";
import DiscoveryCardBase from "../../discover/components/DiscoveryCardBase";
import { discoveryCategoryLabel } from "../../discover/discover.copy";
import { communityLocale } from "../../discover/communities/communityDiscover.copy";
import { Button } from "../../../shared/ui/primitives";
import { profileCopy } from "../../user/profile/profile.copy";

type Item = {
  _id: string; title: string; images?: string[]; category?: string; cityId?: string;
  dateStart: string; eventType?: string;
};

export default function MyEventCard({ item, onDelete }: { item: Item; onDelete: (id: string) => void }) {
  const locale = communityLocale();
  const copy = profileCopy();
  const date = new Date(item.dateStart);
  const category = item.category ? discoveryCategoryLabel(item.category, locale) : undefined;
  return <DiscoveryCardBase type="event" title={item.title} image={item.images?.[0]} categoryLabel={category}
    metadata={[category, item.cityId, !Number.isNaN(date.getTime()) ? date.toLocaleDateString(locale) : undefined]}
    onOpen={() => router.push({ pathname: "/event/[id]", params: { id: item._id } })}
    actions={<>
      <Button label={copy.editContent} variant="secondary" size="small"
        onPress={() => router.push({ pathname: "/event/[id]", params: { id: item._id, edit: "true" } })} />
      <Button label={copy.deleteContent} variant="ghost" size="small" onPress={() => onDelete(item._id)} />
    </>} />;
}
