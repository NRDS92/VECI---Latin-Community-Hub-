"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  CommunityDiscoverCategorySchema,
  CommunityDiscoverScopeKindSchema,
  normalizeCommunityDiscoverSearch,
} from "@ndrs92/contracts";
import { Badge } from "@/components/ui/primitives/Badge";
import { Button } from "@/components/ui/primitives/Button";
import { Text } from "@/components/ui/primitives/Text";
import { useCommunityDiscover } from "@/features/discover/useCommunityDiscover";
import type { CommunityDiscoverFilters } from "@/features/discover/communityDiscover.service";
import { communityDiscoverCities } from "@/features/discover/communityDiscoverCities";
import { Link } from "@/i18n/navigation";

const fieldStyle = "min-h-11 w-full min-w-0 rounded-[var(--veci-component-button-radius)] border border-veci-border bg-veci-surface px-3 text-veci-text";
const noticeStyle = "mt-5 rounded-2xl border border-veci-divider/45 bg-veci-surface p-5";
const fields = { cityId: "", categoryId: "", scopeKind: "", search: "" };

function CommunityResults({ filters, onClear, onUnsupported }: {
  filters: CommunityDiscoverFilters;
  onClear: () => void;
  onUnsupported: () => void;
}) {
  const t = useTranslations("CommunityDiscover");
  const page = useCommunityDiscover(filters);
  useEffect(() => {
    if (page.failure === "unsupported") onUnsupported();
  }, [page.failure, onUnsupported]);

  const hasFilters = Object.values(filters).some(Boolean);
  return (
    <div>
      {!!page.items.length && (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {page.items.map(card => (
            <li key={card.id} className="min-w-0">
              <article className="h-full overflow-hidden rounded-2xl border border-veci-divider/45 bg-veci-surface p-5">
                <Text as="h3" variant="heading" size="sm">
                  <Link prefetch={false} href={`/communities/${encodeURIComponent(card.slug)}`} className="underline-offset-4 hover:underline">
                    {card.name}
                  </Link>
                </Text>
                {card.canonicalCityId && (
                  <Text as="p" variant="metadata" tone="muted" className="mt-1">
                    {t("displayLocation", card.displayLocation)}
                  </Text>
                )}
                {(card.categoryId || card.geographicScope) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {card.categoryId && <Badge label={t(`categories.${card.categoryId}`)} />}
                    {card.geographicScope && <Badge label={t(`scopes.${card.geographicScope.kind}`)} />}
                  </div>
                )}
                {card.summary && <Text as="p" className="mt-3">{card.summary}</Text>}
              </article>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className={page.pending ? noticeStyle : "sr-only"}>
        {page.pending ? t("loading") : page.items.length ? t("loaded", { count: page.items.length }) : ""}
      </p>
      {page.failure && page.failure !== "unsupported" && (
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
      {(page.items.length > 0 || (!page.pending && !page.failure)) && (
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

export default function CommunityDiscovery({ onUnsupported }: { onUnsupported: () => void }) {
  const t = useTranslations("CommunityDiscover");
  const [draft, setDraft] = useState(fields);
  const [filters, setFilters] = useState<CommunityDiscoverFilters>({});

  function clear() {
    setDraft(fields);
    setFilters({});
  }

  return (
    <section aria-labelledby="community-discover-heading" className="pb-12">
      <Text id="community-discover-heading" as="h2" variant="heading">{t("title")}</Text>
      <form className="mt-4 rounded-2xl border border-veci-divider/45 bg-veci-surface p-4" onSubmit={event => {
        event.preventDefault();
        const category = CommunityDiscoverCategorySchema.safeParse(draft.categoryId);
        const scope = CommunityDiscoverScopeKindSchema.safeParse(draft.scopeKind);
        setFilters({
          cityId: draft.cityId || undefined,
          categoryId: category.success ? category.data : undefined,
          scopeKind: scope.success ? scope.data : undefined,
          search: normalizeCommunityDiscoverSearch(draft.search) || undefined,
        });
      }}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="min-w-0 space-y-1">
            <span className="block text-sm font-semibold">{t("search")}</span>
            <input className={fieldStyle} type="search" maxLength={120} value={draft.search}
              onChange={event => setDraft({ ...draft, search: event.target.value })} />
          </label>
          <label className="min-w-0 space-y-1">
            <span className="block text-sm font-semibold">{t("city")}</span>
            <select className={fieldStyle} value={draft.cityId} onChange={event => setDraft({ ...draft, cityId: event.target.value })}>
              <option value="">{t("anyCity")}</option>
              {communityDiscoverCities.map(({ canonicalCityId, label }) => <option key={canonicalCityId} value={canonicalCityId}>{label}</option>)}
            </select>
          </label>
          <label className="min-w-0 space-y-1">
            <span className="block text-sm font-semibold">{t("category")}</span>
            <select className={fieldStyle} value={draft.categoryId} onChange={event => setDraft({ ...draft, categoryId: event.target.value })}>
              <option value="">{t("anyCategory")}</option>
              {CommunityDiscoverCategorySchema.options.map(id => <option key={id} value={id}>{t(`categories.${id}`)}</option>)}
            </select>
          </label>
          <label className="min-w-0 space-y-1">
            <span className="block text-sm font-semibold">{t("scope")}</span>
            <select className={fieldStyle} value={draft.scopeKind} onChange={event => setDraft({ ...draft, scopeKind: event.target.value })}>
              <option value="">{t("anyScope")}</option>
              {CommunityDiscoverScopeKindSchema.options.map(id => <option key={id} value={id}>{t(`scopes.${id}`)}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="submit">{t("apply")}</Button>
          <Button variant="ghost" onClick={clear}>{t("clear")}</Button>
        </div>
        <p className="mt-3 text-xs text-veci-muted"><a className="underline" href="https://www.openstreetmap.org/copyright">{t("attribution")}</a></p>
      </form>
      <CommunityResults key={JSON.stringify(filters)} filters={filters} onClear={clear} onUnsupported={onUnsupported} />
    </section>
  );
}
