"use client";

import { useEffect, useRef, useState } from "react";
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
  const [deleteTarget, setDeleteTarget] = useState<OwnerFreelancer | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleteSuccess, setDeleteSuccess] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);
  useEffect(() => {
    let active = true;
    freelancerService.mine().then((data) => { if (active) setItems(data); }).catch(() => { if (active) setError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const confirmDelete = async () => {
    if (!deleteTarget || deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    setDeleteError("");
    try {
      await freelancerService.delete(deleteTarget.id);
      setItems((current) => current.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      setDeleteSuccess(true);
    } catch (cause) {
      const status = (cause as { response?: { status?: number } })?.response?.status;
      const key = status === 401 ? "errors.deleteUnauthorized" : status === 403 ? "errors.deleteForbidden" : status === 404 ? "errors.deleteNotFound" : "errors.deleteNetwork";
      setDeleteError(t(key));
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  };

  return <ProtectedRoute><main className="min-h-screen bg-gray-50 px-5 pb-20 pt-28"><div className="mx-auto max-w-5xl"><h1 className="mb-8 text-3xl font-bold">{t("manage.title")}</h1>
    {deleteSuccess && <div role="status" className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-green-900"><p>{t("manage.deleteSuccess")}</p><Link className="mt-2 inline-block font-semibold underline" href="/freelancer/create">{t("manage.deleteCreateAnother")}</Link></div>}
    {loading ? <p role="status">{t("actions.loading")}</p> : error ? <p role="alert">{t("errors.load")}</p> : items.length ? <div className="grid gap-4">{items.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm"><div><h2 className="font-semibold">{item.displayName}</h2><p className="mt-1 text-sm text-gray-600">{item.cityId}, {item.country} · {t(`moderation.${item.moderationStatus}`)}</p></div><div className="flex gap-2"><Link className="rounded-lg border px-4 py-2 text-sm font-semibold" href={`/freelancer/edit/${item.id}`}>{t("manage.edit")}</Link><button type="button" className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-800" onClick={() => { setDeleteError(""); setDeleteTarget(item); }}>{t("manage.deleteButton")}</button></div></article>)}</div> : !deleteSuccess && <div className="rounded-2xl bg-white p-8 text-center"><p className="mb-4 text-gray-600">{t("manage.empty")}</p><Link className="font-semibold text-orange-800 underline" href="/freelancer/create">{t("manage.create")}</Link></div>}
    {deleteTarget && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation"><section role="alertdialog" aria-modal="true" aria-labelledby="freelancer-delete-title" aria-describedby="freelancer-delete-description" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"><h2 id="freelancer-delete-title" className="text-xl font-bold">{t("manage.deleteDialogTitle")}</h2><p id="freelancer-delete-description" className="mt-3 text-gray-700">{t("manage.deleteDialogDescription", { name: deleteTarget.displayName })}</p>{deleteError && <p role="alert" className="mt-4 text-sm text-red-700">{deleteError}</p>}<div className="mt-6 flex justify-end gap-3"><button type="button" className="rounded-lg border px-4 py-2" disabled={deleting} onClick={() => setDeleteTarget(null)}>{t("manage.deleteCancel")}</button><button type="button" className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white disabled:opacity-60" disabled={deleting} onClick={() => void confirmDelete()}>{deleting ? t("manage.deletePending") : t("manage.deleteConfirm")}</button></div></section></div>}
  </div></main></ProtectedRoute>;
}
