"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { OwnerFreelancer } from "@ndrs92/contracts";
import { approveFreelancer, blockFreelancer, getFreelancersForModeration, rejectFreelancer, restoreFreelancer } from "../../../../../features/admin/freelancers/freelancers.admin.service";

export default function FreelancersModerationPage() {
  const [items, setItems] = useState<OwnerFreelancer[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const refresh = () => getFreelancersForModeration().then(setItems);
  useEffect(() => { let active = true; getFreelancersForModeration().then((data) => { if (active) setItems(data); }).catch(() => { if (active) toast.error("Unable to load Freelancer profiles."); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, []);
  const run = async (id: string, action: "approve" | "reject" | "block" | "restore") => {
    if (action === "reject" && (reasons[id]?.trim().length ?? 0) < 3) { toast.error("Enter a rejection reason."); return; }
    setBusyId(id);
    try {
      if (action === "approve") await approveFreelancer(id);
      if (action === "reject") await rejectFreelancer(id, reasons[id].trim());
      if (action === "block") await blockFreelancer(id);
      if (action === "restore") await restoreFreelancer(id);
      await refresh();
      const completedAction = { approve: "approved", reject: "rejected", block: "blocked", restore: "restored" }[action];
      toast.success(`Freelancer ${completedAction}.`);
    } catch { toast.error(`Unable to ${action} this Freelancer.`); }
    finally { setBusyId(""); }
  };
  if (loading) return <div className="p-8 text-sm text-gray-500">Loading Freelancer profiles…</div>;
  return <main className="space-y-6 p-8"><header><h1 className="text-2xl font-semibold">Freelancer moderation</h1><p className="mt-1 text-sm text-gray-500">Review profiles before public publication.</p></header>{items.length === 0 ? <div className="rounded-xl border bg-white p-10 text-center text-gray-500">No Freelancer profiles found.</div> : items.map((item) => <article key={item.id} className="rounded-xl border bg-white p-6 shadow-sm"><div className="flex flex-wrap justify-between gap-4"><div><h2 className="text-xl font-semibold">{item.displayName}</h2><p className="text-sm text-gray-500">{item.headline} · {item.cityId}, {item.country}</p><p className="mt-1 text-xs text-gray-500">Owner {item.ownerId} · {item.category}</p></div><span className="h-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{item.moderationStatus}</span></div><p className="mt-4 whitespace-pre-line text-sm text-gray-700">{item.description}</p><p className="mt-3 text-sm text-gray-600">Services: {item.services.join(", ")}</p>{item.moderationReason ? <p className="mt-2 text-sm text-red-700">Reason: {item.moderationReason}</p> : null}<div className="mt-5 flex flex-wrap gap-3">{item.moderationStatus === "pending" ? <><button disabled={busyId === item.id} onClick={() => void run(item.id, "approve")} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Approve & publish</button><input aria-label={`Rejection reason for ${item.displayName}`} value={reasons[item.id] ?? ""} onChange={(event) => setReasons((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="Rejection reason" className="min-w-56 flex-1 rounded-lg border px-3 py-2 text-sm" /><button disabled={busyId === item.id} onClick={() => void run(item.id, "reject")} className="rounded-lg border border-red-200 px-4 py-2 text-sm text-red-700 disabled:opacity-50">Reject</button></> : null}{item.status === "active" && item.moderationStatus === "approved" ? <button disabled={busyId === item.id} onClick={() => void run(item.id, "block")} className="rounded-lg border px-4 py-2 text-sm text-red-700 disabled:opacity-50">Block</button> : null}{item.status === "blocked" ? <button disabled={busyId === item.id} onClick={() => void run(item.id, "restore")} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50">Restore</button> : null}</div></article>)}</main>;
}
