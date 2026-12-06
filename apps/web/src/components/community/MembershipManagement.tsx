"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import axios from "axios";
import type { ManagedCommunityMember, MembershipAction } from "@ndrs92/contracts";
import { Button } from "@/components/ui/primitives/Button";
import { communityService } from "@/features/communities/community.service";

type Action = MembershipAction["action"];
type MemberLists = { requests: ManagedCommunityMember[]; members: ManagedCommunityMember[] };

export function membershipActions(member: ManagedCommunityMember, actorId: string, owner: boolean): Action[] {
    if (member.userId === actorId || member.role === "owner") return [];
    if (!owner && member.role === "admin") return [];
    if (member.status === "pending") return ["approve", "reject"];
    if (member.status === "banned") return ["unban"];
    if (member.status !== "active") return [];
    return ["remove", "ban", ...(owner ? [member.role === "admin" ? "revoke_admin" as const : "assign_admin" as const] : [])];
}

export default function MembershipManagement({ id, actorId, owner }: { id: string; actorId: string; owner: boolean }) {
    const t = useTranslations("CommunityProfile");
    const dialog = useRef<HTMLDialogElement>(null);
    const inFlight = useRef(false);
    const [lists, setLists] = useState<MemberLists>();
    const [failed, setFailed] = useState(false);
    const [restricted, setRestricted] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [selection, setSelection] = useState<{ member: ManagedCommunityMember; action: Action }>();
    const [saving, setSaving] = useState(false);
    const [actionError, setActionError] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        Promise.all([communityService.getMembershipRequests(id, controller.signal), communityService.getMembers(id, controller.signal)])
            .then(([requests, members]) => {
                if (!controller.signal.aborted) setLists({ requests, members });
            })
            .catch(error => {
                if (controller.signal.aborted) return;
                setRestricted(axios.isAxiosError(error) && [401, 403, 404].includes(error.response?.status ?? 0));
                setFailed(true);
            });
        return () => controller.abort();
    }, [attempt, id]);

    function reload() {
        setLists(undefined);
        setFailed(false);
        setRestricted(false);
        setAttempt(value => value + 1);
    }

    async function apply() {
        if (!selection || inFlight.current) return;
        inFlight.current = true;
        setSaving(true);
        setActionError(false);
        try {
            await communityService.manageMember(id, selection.member.userId, selection.action);
            dialog.current?.close();
            setSelection(undefined);
            reload();
        } catch (error) {
            if (axios.isAxiosError(error) && [401, 403, 404, 409].includes(error.response?.status ?? 0)) {
                dialog.current?.close();
                setSelection(undefined);
                reload();
            }
            setActionError(true);
        } finally {
            inFlight.current = false;
            setSaving(false);
        }
    }

    return (
        <section id="membership-management" aria-labelledby="membership-management-title"
            className="scroll-mt-24 space-y-4 rounded-2xl border border-veci-divider bg-veci-surface p-4 text-veci-text sm:p-6">
            <h2 id="membership-management-title" className="text-xl font-semibold">{t("manage")}</h2>
            {failed ? (
                <div className="space-y-2"><p role="alert">{t(restricted ? "unavailable" : "membersError")}</p>
                    {!restricted && <Button variant="secondary" onClick={reload}>{t("retry")}</Button>}
                </div>
            ) : !lists ? <p role="status">{t("membersLoading")}</p> : (
                (["requests", "members"] as const).map(group => (
                    <section key={group} className="space-y-3">
                        <h3 className="font-semibold">{t(group)}</h3>
                        {!lists[group].length ? <p className="text-sm text-veci-muted">{t(group === "requests" ? "noRequests" : "noMembers")}</p> : (
                            <ul className="space-y-2">
                                {lists[group].map(member => (
                                    <li key={member.userId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-veci-divider p-3">
                                        <div className="flex min-w-0 items-center gap-3">
                                            {member.profileImage && <img alt="" src={member.profileImage} className="size-9 shrink-0 rounded-full object-cover" />}
                                            <div className="min-w-0"><p className="break-words font-medium">{member.name}</p>
                                                <p className="text-sm text-veci-muted">{t("roles." + member.role)} · {t("membership." + member.status)}</p>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {membershipActions(member, actorId, owner).map(action => (
                                                <Button size="sm" key={action} variant="secondary" disabled={saving}
                                                    onClick={() => { setActionError(false); setSelection({ member, action }); dialog.current?.showModal(); }}>
                                                    {t("actions." + action)}
                                                </Button>
                                            ))}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                ))
            )}
            {actionError && !selection && <p role="alert">{t("actionFailed")}</p>}
            <dialog ref={dialog} onClose={() => setSelection(undefined)} onCancel={event => { if (saving) event.preventDefault(); }}
                aria-labelledby="membership-confirm-title" className="m-auto w-[min(90vw,32rem)] space-y-4 rounded-xl border border-veci-divider bg-veci-surface p-6 text-veci-text backdrop:bg-black/50">
                <h3 id="membership-confirm-title" className="text-lg font-semibold">{t("confirmAction")}</h3>
                {selection && <p>{selection.member.name} · {t("actions." + selection.action)}</p>}
                {actionError && <p role="alert">{t("actionFailed")}</p>}
                <div className="flex flex-wrap justify-end gap-3">
                    <Button disabled={saving} variant="secondary" onClick={() => dialog.current?.close()}>{t("cancel")}</Button>
                    <Button disabled={saving} onClick={apply}>{t("confirm")}</Button>
                </div>
            </dialog>
        </section>
    );
}
