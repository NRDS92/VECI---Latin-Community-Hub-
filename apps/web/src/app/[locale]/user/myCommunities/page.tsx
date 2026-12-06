"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { MyCommunitySchema, type MyCommunity } from "@ndrs92/contracts";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "@/i18n/navigation";
import api from "@/lib/api";

const groups = ["owner", "admin", "member", "pending"] as const;

export default function MyCommunitiesPage() {
  const { user, loading } = useAuth();
  const t = useTranslations("CommunityDiscover");

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 pb-16 pt-28">
      <h1 className="text-3xl font-bold">{t("mine")}</h1>
      {loading ? <p role="status">{t("loading")}</p> : user
        ? <MyCommunities key={user._id} />
        : <p>{t("signIn")}</p>}
    </main>
  );
}

function MyCommunities() {
  const t = useTranslations("CommunityDiscover");
  const management = useTranslations("CommunityManagement");
  const [items, setItems] = useState<MyCommunity[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get<{ success: boolean; data: unknown }>("/communities/me", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (data.success !== true) throw new Error("Invalid Community account response");
        setItems(MyCommunitySchema.array().parse(data.data));
        setState("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setState("failed");
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="mt-6 space-y-6">
      <Link href="/create/community" className="font-semibold text-veci-action underline">{t("create")}</Link>
      {state === "loading" && <p role="status">{t("loading")}</p>}
      {state === "failed" && (
        <div><p role="alert">{t("failed")}</p>
          <button type="button" className="underline" onClick={() => { setState("loading"); setAttempt(value => value + 1); }}>{t("retry")}</button>
        </div>
      )}
      {state === "ready" && items.length === 0 && <p>{t("mineEmpty")}</p>}
      {state === "ready" && groups.map(group => {
        const members = items.filter(item => group === "pending"
          ? item.membershipStatus === "pending"
          : item.membershipStatus === "active" && item.membershipRole === group);
        if (!members.length) return null;
        return (
          <section key={group}>
            <h2 className="text-xl font-semibold">{t(group)}</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {members.map(item => (
                <li key={item.id} className="min-w-0 rounded-xl border border-veci-divider/45 p-4">
                  <h3 className="break-words font-semibold">{item.name}</h3>
                  <p className="text-sm text-veci-muted">{t("displayLocation", { cityId: item.cityId, country: item.country })}</p>
                  <Link prefetch={false} href={"/communities/" + encodeURIComponent(item.slug)} className="text-veci-action underline">{t("profile")}</Link>
                  {item.membershipStatus === "active" && (item.membershipRole === "owner" || item.membershipRole === "admin") && (
                    <Link prefetch={false} href={"/user/myCommunities/" + encodeURIComponent(item.id)} className="ml-4 text-veci-action underline">{management("manage")}</Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
