"use client";

import { BusinessOfferModerationRequestSchema } from "@ndrs92/contracts";
import { isAxiosError } from "axios";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
    inspectBusinessOffer,
    listAdminBusinessPromotions,
    type AdminPromotionPage,
    moderateBusinessOffer,
    type ModerationAction,
    type ModerationResource,
    type OfferModeration,
} from "../../features/admin/business/services/business-offer.admin.service";

const button = "rounded-lg border px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50";
const primaryButton = "rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50";

type Inspection =
    | { state: "loading" | "empty" | "disabled" | "error" }
    | { state: "ready"; data: OfferModeration };

function status(error: unknown) {
    return isAxiosError(error) ? error.response?.status : undefined;
}

function readFailure(error: unknown): Inspection {
    const code = status(error);
    if (code === 404) return { state: "empty" };
    if (code === 401 || code === 403 || code === 503) return { state: "disabled" };
    return { state: "error" };
}

export default function BusinessOffersModeration({ businessId }: { businessId: string }) {
    const [promotionId, setPromotionId] = useState<string>();
    const [cursorStack, setCursorStack] = useState<string[]>([]);
    const [requestNumber, setRequestNumber] = useState(0);
    const [list, setList] = useState<AdminPromotionPage | "loading" | "error">("loading");
    const cursor = cursorStack.at(-1);

    useEffect(() => {
        const controller = new AbortController();
        listAdminBusinessPromotions(businessId, cursor, controller.signal).then(
            (data) => { if (!controller.signal.aborted) setList(data); },
            () => { if (!controller.signal.aborted) setList("error"); },
        );
        return () => controller.abort();
    }, [businessId, cursor, requestNumber]);

    function refreshList() {
        setList("loading");
        setRequestNumber(value => value + 1);
    }

    return (
        <section className="space-y-4 border-t pt-5">
            <h3 className="text-lg font-semibold">Menus &amp; Promotions</h3>
            <ModerationCard key={businessId} businessId={businessId} title="Menu" />
            <section className="space-y-2" aria-label="Promotions">
                <h4 className="font-semibold">Promotions</h4>
                {list === "loading" ? <p role="status" className="text-sm">Loading promotions…</p>
                    : list === "error" ? <div role="alert" className="text-sm">
                        <p>Could not load promotions.</p>
                        <button type="button" className={button} onClick={refreshList}>Retry promotions</button>
                    </div> : <>
                        {list.items.length === 0 ? <p className="text-sm text-gray-600">No promotions on this page.</p> : (
                            <ul className="divide-y rounded-lg border">
                                {list.items.map(item => (
                                    <li key={item.id}>
                                        <button type="button" aria-pressed={promotionId === item.id}
                                            onClick={() => setPromotionId(item.id)}
                                            className="w-full break-words px-3 py-2 text-left text-sm hover:bg-gray-50 aria-pressed:bg-gray-100">
                                            <span className="block font-medium">{item.title || "Untitled promotion"}</span>
                                            <span className="capitalize">{item.state}</span> · {item.hidden ? "Hidden" : "Not hidden"} · {item.reportCount} {item.reportCount === 1 ? "report" : "reports"}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <div className="flex gap-2">
                            {cursor && <button type="button" className={button} onClick={() => {
                                setList("loading");
                                setCursorStack(stack => stack.slice(0, -1));
                                setPromotionId(undefined);
                            }}>Previous promotions</button>}
                            {list.nextCursor && <button type="button" className={button} onClick={() => {
                                const nextCursor = list.nextCursor;
                                if (!nextCursor) return;
                                setList("loading");
                                setCursorStack(stack => [...stack, nextCursor]);
                                setPromotionId(undefined);
                            }}>Next promotions</button>}
                        </div>
                    </>}
            </section>
            {promotionId && (
                <ModerationCard key={promotionId} businessId={businessId} promotionId={promotionId}
                    title="Promotion details" onRefreshList={refreshList} />
            )}
        </section>
    );
}

function ModerationCard({ businessId, promotionId, title, onRefreshList }: ModerationResource & {
    title: string;
    onRefreshList?: () => void;
}) {
    const [inspection, setInspection] = useState<Inspection>({ state: "loading" });
    const [requestNumber, setRequestNumber] = useState(0);
    const [action, setAction] = useState<ModerationAction>();
    const [notice, setNotice] = useState("");
    const saving = useRef(false);

    useEffect(() => {
        const controller = new AbortController();
        inspectBusinessOffer({ businessId, promotionId }, controller.signal).then(
            (data) => { if (!controller.signal.aborted) setInspection({ state: "ready", data }); },
            (error: unknown) => { if (!controller.signal.aborted) setInspection(readFailure(error)); },
        );
        return () => controller.abort();
    }, [businessId, promotionId, requestNumber]);

    function refresh() {
        setInspection({ state: "loading" });
        setRequestNumber((value) => value + 1);
    }

    async function confirm(reason: string) {
        if (!action || saving.current || inspection.state !== "ready") return;
        saving.current = true;
        try {
            await moderateBusinessOffer({ businessId, promotionId }, action, inspection.data.revision, reason);
            setNotice(action === "hide" ? "Resource hidden." : "Resource restored to private draft.");
        } catch (error) {
            setNotice(status(error) === 412
                ? "This resource changed. Review the refreshed state before trying again."
                : "The action could not be confirmed. Review the refreshed state before trying again.");
        } finally {
            saving.current = false;
            setAction(undefined);
            refresh();
            onRefreshList?.();
        }
    }

    return (
        <div className="space-y-3 rounded-xl border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="break-all font-semibold">{title}</h4>
                <button type="button" className={button} onClick={refresh} disabled={inspection.state === "loading"}>Refresh</button>
            </div>
            {notice && <p role="status" className="text-sm">{notice}</p>}
            {inspection.state === "loading" && <p role="status" className="text-sm text-gray-600">Loading moderation details…</p>}
            {inspection.state === "empty" && <p className="text-sm text-gray-600">{promotionId ? "No promotion found for this ID and business." : "No menu found for this business."}</p>}
            {inspection.state === "disabled" && <p className="text-sm text-gray-600">Moderation access is unavailable for this session or service.</p>}
            {inspection.state === "error" && <p role="alert" className="text-sm text-red-700">Could not load moderation details.</p>}
            {inspection.state === "ready" && (
                <>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                        <div><dt className="text-gray-600">Publication state</dt><dd className="capitalize">{inspection.data.state}</dd></div>
                        <div><dt className="text-gray-600">Moderation</dt><dd>{inspection.data.hidden ? "Hidden" : "Not hidden"}</dd></div>
                    </dl>
                    <ModerationHistory data={inspection.data} />
                    <button type="button" className={button} onClick={() => setAction(inspection.data.hidden ? "restore" : "hide")}>
                        {inspection.data.hidden ? "Restore" : "Hide"} {promotionId ? "promotion" : "menu"}
                    </button>
                </>
            )}
            {action && <ModerationConfirmation action={action} cancel={() => setAction(undefined)} confirm={confirm} />}
        </div>
    );
}

function ModerationHistory({ data }: { data: OfferModeration }) {
    return (
        <div className="space-y-3 text-sm">
            <div>
                <h5 className="font-medium">Recent reports</h5>
                {data.reports.length === 0 ? <p className="text-gray-600">No recent reports.</p> : (
                    <ul className="divide-y">
                        {data.reports.map((report) => <li key={report.id} className="break-words py-2">
                            <p>{report.reason}</p><time dateTime={report.at} className="text-gray-600">{new Date(report.at).toLocaleString()}</time>
                        </li>)}
                    </ul>
                )}
            </div>
            <div>
                <h5 className="font-medium">Moderation history</h5>
                {data.history.length === 0 ? <p className="text-gray-600">No moderation actions recorded.</p> : (
                    <ul className="divide-y">
                        {data.history.map((entry) => <li key={entry.revision} className="break-words py-2">
                            <p className="font-medium capitalize">{entry.action}</p>
                            <p>{entry.reason}</p>
                            <time dateTime={entry.at} className="text-gray-600">{new Date(entry.at).toLocaleString()}</time>
                            {entry.actorId && <p className="text-gray-600">Moderator {entry.actorId}</p>}
                        </li>)}
                    </ul>
                )}
            </div>
        </div>
    );
}

function ModerationConfirmation({ action, cancel, confirm }: {
    action: ModerationAction;
    cancel: () => void;
    confirm: (reason: string) => Promise<void>;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const reasonId = useId();
    const [reason, setReason] = useState("");
    const [pending, setPending] = useState(false);
    const result = BusinessOfferModerationRequestSchema.safeParse({ reason });

    useEffect(() => {
        const element = dialog.current;
        element?.showModal();
        return () => element?.close();
    }, []);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!result.success || pending) return;
        setPending(true);
        await confirm(result.data.reason);
    }

    return (
        <dialog ref={dialog} aria-labelledby={titleId}
            className="m-auto w-[min(90vw,28rem)] rounded-xl p-5 shadow-xl backdrop:bg-black/40"
            onCancel={(event) => { event.preventDefault(); if (!pending) cancel(); }}>
            <form className="space-y-4" onSubmit={submit}>
                <h4 id={titleId} className="font-semibold">{action === "hide" ? "Confirm hide" : "Confirm restore"}</h4>
                <p className="text-sm text-gray-600">{action === "hide"
                    ? "This removes the resource from public access."
                    : "This clears the moderation hide and leaves the resource private."}</p>
                <div>
                    <label htmlFor={reasonId} className="block text-sm font-medium">Moderation reason</label>
                    <textarea id={reasonId} required minLength={3} maxLength={500} disabled={pending}
                        className="w-full rounded-lg border px-3 py-2 text-sm" value={reason}
                        onChange={(event) => setReason(event.target.value)} />
                    <p className="text-xs text-gray-600">Enter 3–500 characters.</p>
                </div>
                <div className="flex justify-end gap-2">
                    <button type="button" className={button} onClick={cancel} disabled={pending}>Cancel</button>
                    <button className={primaryButton} disabled={pending || !result.success}>
                        {pending ? "Saving…" : action === "hide" ? "Confirm hide" : "Confirm restore"}
                    </button>
                </div>
            </form>
        </dialog>
    );
}
