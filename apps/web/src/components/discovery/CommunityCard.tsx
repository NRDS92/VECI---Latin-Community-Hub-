import type { PublicCommunityDiscoverImageCard } from "@ndrs92/contracts";
import Image from "next/image";
import { UsersRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/primitives/Badge";
import { Link } from "@/i18n/navigation";

export default function CommunityCard({ card }: { card: PublicCommunityDiscoverImageCard }) {
  const t = useTranslations("CommunityDiscover");
  return (
    <article className="h-full overflow-hidden rounded-2xl border border-veci-divider/45 bg-veci-surface shadow-sm">
      <Link prefetch={false} href={"/communities/" + encodeURIComponent(card.slug)}
        className="block h-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-veci-focus">
        <div aria-hidden="true" className="relative grid aspect-video place-items-center bg-veci-subtle text-veci-muted">
          {card.imageUrl ? <Image fill src={card.imageUrl} alt="" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" /> : <UsersRound size={40} strokeWidth={1.5} />}
        </div>
        <div className="space-y-2 p-5">
          <h3 className="line-clamp-2 break-words text-xl font-semibold">{card.name}</h3>
          {card.displayLocation.cityId && <p className="truncate text-sm text-veci-muted">{t("displayLocation", card.displayLocation)}</p>}
          <div className="flex flex-wrap gap-2">
            {card.categoryId && <Badge label={t("categories." + card.categoryId)} />}
            {card.geographicScope && <Badge label={t("scopes." + card.geographicScope.kind)} />}
          </div>
          {card.summary && <p className="line-clamp-3 break-words text-sm">{card.summary}</p>}
        </div>
      </Link>
    </article>
  );
}
