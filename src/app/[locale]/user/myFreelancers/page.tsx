"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { OwnerFreelancer } from "@ndrs92/contracts";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { Link } from "@/i18n/navigation";
import { freelancerService } from "@/features/freelancers/freelancer.service";

export default function MyFreelancersPage() {
  const t = useTranslations("Freelancer");
  const [items, setItems] = useState<OwnerFreelancer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    freelancerService.mine().then((data) => { if (active) setItems(data); }).catch(() => { if (active) setError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return <ProtectedRoute><main className="min-h-screen bg-gray-50 px-5 pb-20 pt-28"><div className="mx-auto max-w-5xl"><h1 className="mb-8 text-3xl font-bold">{t("manage.title")}</h1>{loading ? <p role="status">{t("actions.loading")}</p> : error ? <p role="alert">{t("errors.load")}</p> : items.length ? <div className="grid gap-4">{items.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm"><div><h2 className="font-semibold">{item.displayName}</h2><p className="mt-1 text-sm text-gray-600">{item.cityId}, {item.country} · {t(`moderation.${item.moderationStatus}`)}</p></div><Link className="rounded-lg border px-4 py-2 text-sm font-semibold" href={`/freelancer/edit/${item.id}`}>{t("manage.edit")}</Link></article>)}</div> : <div className="rounded-2xl bg-white p-8 text-center"><p className="mb-4 text-gray-600">{t("manage.empty")}</p><Link className="font-semibold text-orange-800 underline" href="/freelancer/create">{t("manage.create")}</Link></div>}</div></main></ProtectedRoute>;
}
