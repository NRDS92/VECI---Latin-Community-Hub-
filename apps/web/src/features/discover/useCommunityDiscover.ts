import { useEffect, useState } from "react";
import type { PublicCommunityDiscoverImageCard } from "@ndrs92/contracts";
import {
  CommunityDiscoverError, fetchCommunityDiscover, type CommunityDiscoverFilters,
} from "./communityDiscover.service";

type Failure = "retry" | "unavailable" | "unsupported";
type PageState = {
  items: PublicCommunityDiscoverImageCard[];
  nextCursor?: string;
  pending: boolean;
  failure?: Failure;
};

const initialState: PageState = { items: [], pending: true };

// The results component is keyed by the effective filter set. Each mount owns one traversal.
export function useCommunityDiscover(filters: CommunityDiscoverFilters) {
  const { cityId, categoryId, scopeKind, search } = filters;
  const [request, setRequest] = useState<{ cursor?: string }>({});
  const [page, setPage] = useState<PageState>(initialState);

  useEffect(() => {
    const controller = new AbortController();
    fetchCommunityDiscover({ cityId, categoryId, scopeKind, search }, request.cursor, controller.signal)
      .then(({ items, nextCursor }) => {
        if (controller.signal.aborted) return;
        setPage(previous => {
          const combined = request.cursor ? [...previous.items, ...items] : items;
          const seen = new Set<string>();
          return {
            items: combined.filter(item => {
              if (seen.has(item.id)) return false;
              seen.add(item.id);
              return true;
            }),
            nextCursor: nextCursor === request.cursor ? undefined : nextCursor,
            pending: false,
          };
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const status = error instanceof CommunityDiscoverError ? error.status : undefined;
        const failure = status === 503 ? "unavailable"
          : status === 404 || status === 406 || status === 501 ? "unsupported" : "retry";
        setPage(previous => ({ ...previous, pending: false, failure }));
      });
    return () => controller.abort();
  }, [cityId, categoryId, scopeKind, search, request]);

  return {
    ...page,
    refresh() {
      setPage(initialState);
      setRequest({});
    },
    retry() {
      setPage(previous => ({ ...previous, pending: true, failure: undefined }));
      setRequest({ ...request });
    },
    more() {
      if (page.pending || page.failure || !page.nextCursor) return;
      setPage(previous => ({ ...previous, pending: true }));
      setRequest({ cursor: page.nextCursor });
    },
  };
}
