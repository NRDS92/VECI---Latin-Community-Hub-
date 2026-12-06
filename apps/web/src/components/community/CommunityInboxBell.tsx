"use client";

import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { inboxApi, inboxChanged } from "@/features/communities/community-notifications.api";

export default function CommunityInboxBell() {
    const t = useTranslations("CommunityInbox");
    const [count, setCount] = useState<number>();
    useEffect(() => {
        let request: AbortController | undefined;
        function refresh() {
            if (document.visibilityState === "hidden") return;
            request?.abort();
            const controller = new AbortController();
            request = controller;
            inboxApi.list("unread", undefined, controller.signal, 1)
                .then(page => { if (!controller.signal.aborted) setCount(page.unreadCount); })
                .catch(() => { if (!controller.signal.aborted) setCount(undefined); });
        }
        refresh();
        const timer = window.setInterval(refresh, 60_000);
        document.addEventListener("visibilitychange", refresh);
        window.addEventListener(inboxChanged, refresh);
        return () => {
            request?.abort();
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", refresh);
            window.removeEventListener(inboxChanged, refresh);
        };
    }, []);
    return <Link href="/user/notifications" aria-label={count === undefined ? t("title") : t("badge", { count })}
        className="relative ml-auto mr-2 grid size-10 shrink-0 place-items-center rounded-lg text-veci-text hover:bg-veci-subtle focus-visible:outline-2 focus-visible:outline-veci-action lg:ml-0">
        <Bell aria-hidden="true" size={20} />
        {Boolean(count) && <span aria-hidden="true" className="absolute -right-1 -top-1 rounded-full bg-veci-action px-1.5 text-xs text-white">
            {count! > 99 ? "99+" : count}
        </span>}
    </Link>;
}
