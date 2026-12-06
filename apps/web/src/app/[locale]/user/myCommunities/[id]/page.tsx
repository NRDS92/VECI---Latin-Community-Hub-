"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import axios from "axios";
import type { CommunityClosureRequest, OwnerCommunity } from "@ndrs92/contracts";
import { useAuth } from "@/components/auth/AuthProvider";
import MembershipManagement from "@/components/community/MembershipManagement";
import CommunityForm from "@/components/create/CommunityForm";
import { Button } from "@/components/ui/primitives/Button";
import { communityService } from "@/features/communities/community.service";
import { Link } from "@/i18n/navigation";

export default function ManageCommunityPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useAuth();
  const t = useTranslations("CommunityManagement");

  return (
    <main className="mx-auto min-h-screen max-w-3xl space-y-6 px-5 pb-16 pt-28">
      <Link href="/user/myCommunities" className="text-veci-action underline">{t("back")}</Link>
      <h1 className="text-3xl font-bold">{t("edit")}</h1>
      {loading ? <p role="status">{t("loading")}</p> : user
        ? <ManagedCommunity key={user._id + ":" + id} id={id} userId={user._id} />
        : <Link href="/login" className="text-veci-action underline">{t("signIn")}</Link>}
    </main>
  );
}

function ManagedCommunity({ id, userId }: { id: string; userId: string }) {
  const t = useTranslations("CommunityManagement");
  const [owner, setOwner] = useState<OwnerCommunity>();
  const [error, setError] = useState<"forbidden" | "loadFailed">();

  useEffect(() => {
    const controller = new AbortController();
    communityService.getOwner(id, controller.signal).then(result => {
      if (!controller.signal.aborted) setOwner(result);
    }).catch(cause => {
      if (!controller.signal.aborted) setError(axios.isAxiosError(cause) && cause.response?.status === 403 ? "forbidden" : "loadFailed");
    });
    return () => controller.abort();
  }, [id]);

  if (error) return <p role="alert">{t(error)}</p>;
  if (!owner) return <p role="status">{t("loading")}</p>;
  return (
    <>
      <CommunityForm initial={owner} />
      {owner.status === "active" && owner.moderationStatus === "approved" && <MembershipManagement id={id} actorId={userId} owner={owner.ownerId === userId} />}
      {owner.ownerId === userId && <ClosurePanel id={id} eligible={owner.status === "active" && owner.moderationStatus === "approved"} />}
    </>
  );
}

function ClosurePanel({ id, eligible }: { id: string; eligible: boolean }) {
  const t = useTranslations("CommunityManagement");
  const dialog = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const [closure, setClosure] = useState<CommunityClosureRequest | null>();
  const [availability, setAvailability] = useState<"checking" | "ready" | "unavailable" | "failed">("checking");
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    communityService.getCurrentClosure(id, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setClosure(result);
      setAvailability("ready");
    }).catch(error => {
      if (controller.signal.aborted) return;
      setAvailability(axios.isAxiosError(error) && error.response?.status === 404 ? "unavailable" : "failed");
    });
    return () => controller.abort();
  }, [id, attempt]);

  async function submitClosure() {
    if (submitting.current || !eligible || availability !== "ready" || closure?.status === "pending") return;
    submitting.current = true;
    setSaving(true);
    setSubmitError(false);
    try {
      setClosure(await communityService.requestClosure(id));
      dialog.current?.close();
    } catch {
      setSubmitError(true);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-veci-divider p-4" aria-labelledby="closure-title">
      <h2 id="closure-title" className="text-xl font-semibold">{t("closureTitle")}</h2>
      <p>{t("closureExplanation")}</p>
      {availability !== "ready" && <p role="status">{t(availability)}</p>}
      {availability === "failed" && (
        <Button type="button" variant="secondary" onClick={() => { setAvailability("checking"); setAttempt(value => value + 1); }}>{t("retry")}</Button>
      )}
      {closure && <p role="status">{t("closureStatus." + closure.status)}</p>}
      {availability === "ready" && !eligible && <p>{t("ineligible")}</p>}
      {availability === "ready" && eligible && closure?.status !== "pending" && closure?.status !== "approved" && (
        <Button type="button" variant="secondary" onClick={() => { setSubmitError(false); dialog.current?.showModal(); }}>{t("requestClosure")}</Button>
      )}
      <dialog ref={dialog} onCancel={event => { if (saving) event.preventDefault(); }} aria-labelledby="closure-confirm-title"
        className="m-auto w-[min(90vw,32rem)] space-y-4 rounded-xl border border-veci-divider bg-veci-surface p-6 text-veci-text backdrop:bg-black/50">
        <h3 id="closure-confirm-title" className="text-lg font-semibold">{t("confirmClosure")}</h3>
        <p>{t("closureExplanation")}</p>
        {submitError && <p role="alert">{t("closureFailed")}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="secondary" disabled={saving} onClick={() => dialog.current?.close()}>{t("cancel")}</Button>
          <Button type="button" disabled={saving} onClick={submitClosure}>{t(saving ? "submittingClosure" : "requestClosure")}</Button>
        </div>
      </dialog>
    </section>
  );
}
