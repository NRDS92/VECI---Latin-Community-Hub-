"use client";

import { useEffect, useRef, useState } from "react";
import {
    hasPendingOffers, hasPreparedOffers, persistPreparedOffer,
    type PreparedOffers, type PreparedTarget,
} from "./prepared-business-offers";

const empty: PreparedOffers = { promotions: [] };

function restore(key: string | undefined): PreparedOffers {
    if (!key || typeof window === "undefined") return empty;
    try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return empty;
        const saved = JSON.parse(raw) as PreparedOffers;
        return Array.isArray(saved.promotions) ? saved : empty;
    } catch {
        return empty;
    }
}

export function usePreparedBusinessOffers(ownerId: string | undefined, unsaved: string) {
    const key = ownerId ? "veci:business-offer-registration:" + ownerId : undefined;
    const [offers, setOffers] = useState(() => restore(key));
    const current = useRef(offers);
    const running = useRef(false);
    const [busy, setBusy] = useState(false);
    const pending = hasPendingOffers(offers);

    function change(next: PreparedOffers) {
        current.current = next;
        setOffers(next);
        if (!key) return;
        try {
            if (next === empty) sessionStorage.removeItem(key);
            else sessionStorage.setItem(key, JSON.stringify(next));
        } catch {
            // In-memory state and the navigation guard still protect drafts in this tab.
        }
    }

    useEffect(() => {
        if (!pending && !busy) return;
        const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
        const guard = (event: MouseEvent) => {
            if (event.target instanceof Element && event.target.closest("a[href]") && !window.confirm(unsaved)) {
                event.preventDefault();
                event.stopPropagation();
            }
        };
        window.addEventListener("beforeunload", unload);
        document.addEventListener("click", guard, true);
        return () => {
            window.removeEventListener("beforeunload", unload);
            document.removeEventListener("click", guard, true);
        };
    }, [pending, busy, unsaved]);

    function update(target: PreparedTarget, patch: { state: NonNullable<PreparedOffers["menu"]>["state"]; locked?: boolean }) {
        const previous = current.current;
        if (target.kind === "menu") {
            if (previous.menu) change({ ...previous, menu: { ...previous.menu, ...patch } });
        } else {
            change({ ...previous, promotions: previous.promotions.map(item => item.key === target.key ? { ...item, ...patch } : item) });
        }
    }

    async function retry() {
        const snapshot = current.current;
        if (!snapshot.businessId || running.current) return;
        running.current = true;
        setBusy(true);
        const id = snapshot.businessId;
        try {
            const menu = snapshot.menu;
            if (menu && menu.state !== "saved") {
                const target = { kind: "menu" } as const;
                update(target, await persistPreparedOffer(id, target, menu,
                    () => update(target, { state: "uncertain", locked: true })));
            }
            for (const promotion of snapshot.promotions) {
                if (promotion.state === "saved") continue;
                const target = { kind: "promotion", key: promotion.key } as const;
                update(target, await persistPreparedOffer(id, target, promotion,
                    () => update(target, { state: "uncertain", locked: true })));
            }
        } finally {
            running.current = false;
            setBusy(false);
        }
    }

    return {
        offers, change, pending, busy, hasOffers: hasPreparedOffers(offers),
        reset: () => change(empty),
        markRegistrationUnconfirmed: () => change({ ...current.current, registrationUnconfirmed: true }),
        clearUnconfirmed: () => change({ ...current.current, registrationUnconfirmed: false }),
        completeRegistration: async (businessId: string) => {
            change({ ...current.current, businessId, registrationUnconfirmed: false });
            await retry();
        },
        retry,
    };
}
