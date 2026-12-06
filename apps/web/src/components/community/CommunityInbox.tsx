"use client";

import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useFormatter, useTranslations } from "next-intl";
import type { CommunityInteractionNotification } from "@ndrs92/contracts";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/primitives/Button";
import { Link, useRouter } from "@/i18n/navigation";
import { inboxApi } from "@/features/communities/community-notifications.api";

export default function CommunityInbox() {
    const t = useTranslations("CommunityInbox");
    const { user, loading } = useAuth();
    return <main className="mx-auto min-h-screen max-w-3xl space-y-4 bg-veci-canvas px-4 pb-16 pt-28 text-veci-text sm:px-6">
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        {loading ? <p role="status">{t("loading")}</p> : user ? <MemberInbox key={user._id} />
            : <Link href="/login" className="text-veci-action underline">{t("signIn")}</Link>}
    </main>;
}

function MemberInbox() {
    const t = useTranslations("CommunityInbox");
    const format = useFormatter();
    const router = useRouter();
    const [filter, setFilter] = useState<"all" | "unread">("all");
    const [items, setItems] = useState<CommunityInteractionNotification[]>();
    const [cursor, setCursor] = useState<string>();
    const [unread, setUnread] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<"error" | "unavailable">();
    const [reload, setReload] = useState(0);
    const request = useRef<AbortController | null>(null);
    const action = useRef(false);

    useEffect(() => {
        const controller = new AbortController();
        request.current = controller;
        inboxApi.list(filter, undefined, controller.signal).then(page => {
            if (controller.signal.aborted) return;
            setItems(page.items);
            setCursor(page.nextCursor);
            setUnread(page.unreadCount);
        }).catch(() => {
            if (!controller.signal.aborted) setError("error");
        });
        return () => { controller.abort(); request.current?.abort(); };
    }, [filter, reload]);

    function restart() {
        request.current?.abort();
        setItems(undefined);
        setCursor(undefined);
        setReload(value => value + 1);
    }

    async function run(task: () => Promise<void>) {
        if (action.current) return;
        action.current = true;
        setBusy(true);
        setError(undefined);
        try {
            await task();
        } catch (failure) {
            if (axios.isAxiosError(failure) && failure.response?.status === 404) {
                restart();
                setError("unavailable");
            } else setError("error");
        } finally {
            action.current = false;
            setBusy(false);
        }
    }

    return <section className="space-y-4">
        <div className="flex flex-wrap gap-2">
            {(["all", "unread"] as const).map(value => <Button key={value} aria-pressed={filter === value} disabled={busy}
                variant={filter === value ? "primary" : "secondary"} onClick={() => {
                    if (value === filter) return;
                    request.current?.abort();
                    setError(undefined);
                    setItems(undefined);
                    setCursor(undefined);
                    setFilter(value);
                }}>{t(value)}</Button>)}
            <Button variant="ghost" disabled={busy || !items || unread === 0} onClick={() => run(async () => {
                await inboxApi.readAll();
                restart();
            })}>{t("markAll")}</Button>
        </div>
        {error && <div role="alert" className="space-y-2"><p>{t(error)}</p>
            <Button variant="secondary" disabled={busy} onClick={() => { setError(undefined); restart(); }}>{t("retry")}</Button>
        </div>}
        {!items && !error && <p role="status">{t("loading")}</p>}
        {items?.length === 0 && <p>{t("empty")}</p>}
        {items && <ul className="space-y-2">{items.map(item => <li key={item.id} className="rounded-xl border border-veci-divider bg-veci-surface p-3">
            <Button variant="ghost" className="w-full justify-start text-left" disabled={busy} onClick={() => run(async () => {
                await inboxApi.read(item.id);
                router.push("/communities/" + encodeURIComponent(item.communitySlug) + "?publication=" + encodeURIComponent(item.postId));
            })}>
                {item.type === "post_likes" ? t("post_likes", { count: item.count ?? 0 }) : t(item.type)}
            </Button>
            <div className="flex flex-wrap gap-2 text-sm text-veci-muted">
                <time dateTime={item.createdAt}>{format.dateTime(new Date(item.createdAt), { dateStyle: "medium", timeStyle: "short" })}</time>
                <span>{item.readAt ? t("read") : t("unread")}</span>
            </div>
        </li>)}</ul>}
        {cursor && <Button variant="secondary" disabled={busy} onClick={() => run(async () => {
            const controller = new AbortController();
            request.current = controller;
            const page = await inboxApi.list(filter, cursor, controller.signal);
            if (controller.signal.aborted) return;
            setItems(current => Array.from(new Map([...(current ?? []), ...page.items].map(item => [item.id, item])).values()));
            setCursor(page.nextCursor);
            setUnread(page.unreadCount);
        })}>{t("more")}</Button>}
    </section>;
}
