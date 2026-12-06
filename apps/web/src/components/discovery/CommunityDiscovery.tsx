"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/primitives/Button";
import { Text } from "@/components/ui/primitives/Text";
import { useCommunityDiscover } from "@/features/discover/useCommunityDiscover";
import type { CommunityDiscoverFilters } from "@/features/discover/communityDiscover.service";
import CommunityCard from "./CommunityCard";

const noticeStyle = "mt-5 rounded-2xl border border-veci-divider/45 bg-veci-surface p-5";

function CommunityResults({ filters, onClear, onUnsupported, compact }: {
  filters: CommunityDiscoverFilters;
  onClear: () => void;
  onUnsupported?: () => void;
  compact: boolean;
}) {
  const t = useTranslations("CommunityDiscover");
  const page = useCommunityDiscover(filters);
  useEffect(() => {
    if (page.failure === "unsupported") onUnsupported?.();
  }, [page.failure, onUnsupported]);

  const hasFilters = Object.values(filters).some(Boolean);
  return (
    <div>
      {!!page.items.length && (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(compact ? page.items.slice(0, 6) : page.items).map(card => (
            <li key={card.id} className="min-w-0">
              <CommunityCard card={card} />
            </li>
          ))}
        </ul>
      )}
      <p role="status" className={page.pending ? noticeStyle : "sr-only"}>
        {page.pending ? t("loading") : page.items.length ? t("loaded", { count: page.items.length }) : ""}
      </p>
      {page.failure && (compact || page.failure !== "unsupported") && (
        <div className={noticeStyle}>
          <p role="alert">{t(page.failure === "unavailable" ? "unavailable" : "failed")}</p>
          <Button className="mt-3" variant="secondary" onClick={page.retry}>{t("retry")}</Button>
        </div>
      )}
      {!page.pending && !page.failure && page.items.length === 0 && (
        <div className={noticeStyle}>
          <p role="status">{t(hasFilters ? "filteredEmpty" : "empty")}</p>
          {hasFilters && <Button className="mt-3" variant="secondary" onClick={onClear}>{t("clear")}</Button>}
        </div>
      )}
      {!compact && (page.items.length > 0 || (!page.pending && !page.failure)) && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="ghost" disabled={page.pending} onClick={page.refresh}>{t("refresh")}</Button>
          {page.nextCursor && (
            <Button className="aria-disabled:opacity-60" variant="secondary" aria-disabled={page.pending || Boolean(page.failure)} onClick={page.more}>{t("more")}</Button>
          )}
        </div>
      )}
    </div>
  );
}


export default function CommunityDiscovery({ filters, unsupportedCity, onClear, onUnsupported, onViewAll }: {
  filters: CommunityDiscoverFilters;
  onClear: () => void;
  onUnsupported?: () => void;
  onViewAll?: () => void;
  unsupportedCity?: boolean;
}) {
  const t = useTranslations("CommunityDiscover");
  return (
    <section aria-labelledby="community-discover-heading" className="pb-12">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Text id="community-discover-heading" as="h2" variant="heading">{t("title")}</Text>
        {onViewAll && <Button variant="secondary" onClick={onViewAll}>{t("viewAll")}</Button>}
      </header>
      {unsupportedCity ? <p role="status" className={noticeStyle}>{t("unsupportedCity")}</p> : <CommunityResults key={JSON.stringify(filters)} filters={filters} compact={Boolean(onViewAll)} onClear={onClear} onUnsupported={onUnsupported} />}
    </section>
  );
}
