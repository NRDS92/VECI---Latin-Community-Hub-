"use client";

import { BusinessMenuDraftSchema, BusinessPromotionDraftSchema, PublishableBusinessMenuSchema,
    type BusinessMenuDraft, type BusinessPromotionDraft } from "@ndrs92/contracts";
import { isAxiosError } from "axios";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMyBusinesses } from "@/features/account/favorites/useMyBusinesses";
import { Link } from "@/i18n/navigation";
import OwnerOfferNavigation from "./OwnerOfferNavigation";
import { button, MenuFields, PromotionFields } from "./OwnerOfferFields";
import { offerLabels, type OfferLabels } from "./owner-offer-labels";
import { eligibleForOffers, listPromotions, readOffer, readOfferCapabilities, saveOffer, transitionOffer,
    type Offer, type OfferCapabilities, type OfferResource, type Transition } from "./owner-offers";

type Draft = BusinessMenuDraft | BusinessPromotionDraft;
const menuDraft: BusinessMenuDraft = { sections: [], attachments: [] };
const promotionDraft: BusinessPromotionDraft = { type: "happy_hour", title: "" };

function status(error: unknown) {
    return isAxiosError(error) ? error.response?.status : undefined;
}

function requestError(error: unknown, t: OfferLabels) {
    const code = status(error);
    if (code === 401 || code === 403 || code === 404) return t.disabled;
    if (code === 400 || code === 422) return t.invalid;
    if (code === 409) return t.cannotPublish;
    return t.error;
}

export default function OwnerOffers({ businessId, kind }: { businessId: string; kind: OfferResource["kind"] }) {
    const locale = useLocale();
    const t = useMemo(() => offerLabels(locale), [locale]);
    const { businesses, loading, error, refetch } = useMyBusinesses();
    const business = businesses.find(item => item._id === businessId);
    return <main className="mx-auto max-w-3xl space-y-4 rounded-2xl bg-veci-surface px-4 pb-16 pt-28 text-veci-text sm:px-6">
        <Link href="/user/myBusiness" className="underline">{t.back}</Link>
        <h1 className="text-2xl font-semibold">{kind === "menu" ? t.menu : t.promotions}</h1>
        {business && <><p>{business.name}</p><OwnerOfferNavigation business={business} t={t} /></>}
        {loading ? <p role="status">{t.loading}</p> : error ? <div role="alert">{t.error} <button type="button" className={button} onClick={() => void refetch()}>{t.retry}</button></div>
            : !business || !eligibleForOffers(business) ? <p>{t.disabled}</p>
                : <OwnerOfferEditor key={businessId} businessId={businessId} kind={kind} t={t} />}
    </main>;
}

export function OwnerOfferEditor({ businessId, kind, t }: {
    businessId: string; kind: OfferResource["kind"]; t: OfferLabels;
}) {
    return kind === "menu"
        ? <Editor businessId={businessId} kind={kind} t={t} />
        : <PromotionList businessId={businessId} t={t} />;
}

function PromotionList({ businessId, t }: { businessId: string; t: OfferLabels }) {
    const [selection, select] = useState<string>();
    const [cursors, setCursors] = useState<string[]>([]);
    const [retry, setRetry] = useState(0);
    const [canCreate, setCanCreate] = useState<boolean>();
    const [result, setResult] = useState<Awaited<ReturnType<typeof listPromotions>> | string>();
    const cursor = cursors.at(-1);
    useEffect(() => {
        if (selection) return;
        const controller = new AbortController();
        Promise.all([
            listPromotions(businessId, cursor, controller.signal),
            readOfferCapabilities(businessId, { kind: "promotion" }, controller.signal).catch(() => undefined),
        ]).then(
            ([data, capability]) => {
                if (controller.signal.aborted) return;
                setResult(data);
                setCanCreate(capability?.draftManagement);
            },
            error => { if (!controller.signal.aborted) setResult(requestError(error, t)); },
        );
        return () => controller.abort();
    }, [businessId, cursor, selection, retry, t]);
    if (selection) return <Editor key={selection} businessId={businessId} kind="promotion"
        promotionId={selection === "new" ? undefined : selection} t={t}
        back={() => { setResult(undefined); select(undefined); }} />;
    return <section className="space-y-3">
        {!result ? <p role="status">{t.loading}</p> : typeof result === "string" ? <div role="alert">{result} <button type="button" className={button}
            onClick={() => { setResult(undefined); setRetry(value => value + 1); }}>{t.retry}</button></div>
            : <>
                <button type="button" className={button} disabled={!canCreate} onClick={() => select("new")}>{t.create}</button>
                {!canCreate && <p>{canCreate === undefined ? t.capabilityUnavailable : t.disabled}{" "}
                    <button className="underline" type="button" onClick={() => { setResult(undefined); setRetry(value => value + 1); }}>{t.retry}</button>
                </p>}
                {!result.items.length && <p>{t.empty}</p>}
                <ul className="divide-y divide-veci-divider">{result.items.map(item => <li key={item.id}>
                    <button type="button" className="w-full break-words py-3 text-left" onClick={() => select(item.id)}>
                        {item.draft.title || t.draft} · {t[item.state]}{item.hidden && " · " + t.hidden}
                    </button>
                </li>)}</ul>
                <div className="flex flex-wrap gap-2">
                    {cursor && <button type="button" className={button} onClick={() => {
                        setResult(undefined); setCursors(cursors.slice(0, -1));
                    }}>{t.previous}</button>}
                    {result.nextCursor && <button type="button" className={button} onClick={() => {
                        setResult(undefined); setCursors([...cursors, result.nextCursor!]);
                    }}>{t.next}</button>}
                </div>
            </>}
    </section>;
}

function Editor({ businessId, kind, promotionId, t, back }: {
    businessId: string; kind: OfferResource["kind"]; promotionId?: string;
    t: OfferLabels; back?: () => void;
}) {
    const initial = kind === "menu" ? menuDraft : promotionDraft;
    const [current, setCurrent] = useState<Offer | null | undefined>(kind === "promotion" && !promotionId ? null : undefined);
    const [draft, setDraft] = useState<Draft>(initial);
    const [baseline, setBaseline] = useState<Draft>(initial);
    const [id, setId] = useState(promotionId);
    const [failure, setFailure] = useState("");
    const [feedback, setFeedback] = useState("");
    const [retry, setRetry] = useState(0);
    const [conflict, setConflict] = useState(false);
    const [server, setServer] = useState<Offer>();
    const pending = useRef(false);
    const [busy, setBusy] = useState(false);
    const [capability, setCapability] = useState<OfferCapabilities | "unavailable">();
    const [capabilityRequest, setCapabilityRequest] = useState(0);
    const revision = current?.revision;

    useEffect(() => {
        const controller = new AbortController();
        const target: OfferResource = kind === "menu" ? { kind } : { kind, id };
        readOfferCapabilities(businessId, target, controller.signal).then(
            data => { if (!controller.signal.aborted) setCapability(data); },
            () => { if (!controller.signal.aborted) setCapability("unavailable"); },
        );
        return () => controller.abort();
    }, [businessId, kind, id, revision, capabilityRequest]);
    const [version, setVersion] = useState(0);
    const requestKey = useRef<string | undefined>(undefined);
    const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
    const resource: OfferResource = kind === "menu" ? { kind } : { kind, id };

    useEffect(() => {
        const originalResource: OfferResource = kind === "menu" ? { kind } : { kind, id: promotionId };
        if (kind === "promotion" && !promotionId) {
            return;
        }
        const controller = new AbortController();
        readOffer(businessId, originalResource, controller.signal).then(
            data => {
                if (controller.signal.aborted) return;
                setCurrent(data); setDraft(data.draft); setBaseline(data.draft);
            },
            error => {
                if (controller.signal.aborted) return;
                if (kind === "menu" && status(error) === 404) setCurrent(null);
                else setFailure(requestError(error, t));
            },
        );
        return () => controller.abort();
    }, [businessId, kind, promotionId, retry, t]);

    useEffect(() => {
        if (!dirty) return;
        const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
        const guard = (event: MouseEvent) => {
            const target = event.target;
            if (target instanceof Element && target.closest("a[href]") && !window.confirm(t.unsaved)) {
                event.preventDefault(); event.stopPropagation();
            }
        };
        window.addEventListener("beforeunload", unload);
        document.addEventListener("click", guard, true);
        return () => {
            window.removeEventListener("beforeunload", unload);
            document.removeEventListener("click", guard, true);
        };
    }, [dirty, t.unsaved]);

    function apply(data: Offer, preserveEdits = false) {
        setCapability(undefined);
        setCapabilityRequest(value => value + 1);
        setCurrent(data); setBaseline(data.draft); setConflict(false); setServer(undefined);
        if ("id" in data) setId(data.id);
        if (!preserveEdits) { setDraft(data.draft); setVersion(value => value + 1); }
    }

    async function perform(task: () => Promise<void>, permission?: "draftManagement" | "publication") {
        if (pending.current) return;
        pending.current = true;
        setBusy(true); setFailure(""); setFeedback("");
        try { await task(); }
        catch (error) {
            if (status(error) === 412) { setConflict(true); setServer(undefined); }
            else {
                if (permission && isAxiosError(error) && error.response?.data?.code === "BUSINESS_OFFER_DISABLED") {
                    setCapability(previous => previous && previous !== "unavailable" ? { ...previous, [permission]: false } : previous);
                }
                setFailure(requestError(error, t));
            }
        } finally { pending.current = false; setBusy(false); }
    }

    async function save(event: FormEvent) {
        event.preventDefault();
        if (!permissions?.draftManagement) return;
        const parsed = ("sections" in draft ? BusinessMenuDraftSchema : BusinessPromotionDraftSchema).safeParse(draft);
        if (!parsed.success) { setFailure(t.invalid); return; }
        await perform(async () => {
            requestKey.current ??= crypto.randomUUID();
            apply(await saveOffer(businessId, resource, parsed.data, current?.revision, requestKey.current));
            setFeedback(t.saved);
        }, "draftManagement");
    }

    function transition(action: Transition) {
        if (!current || dirty || !window.confirm(t.confirm + " · " + t[action] + "?")) return;
        if (action === "publish" && ("sections" in draft ? !PublishableBusinessMenuSchema.safeParse(draft).success : !draft.title.trim() || !draft.schedule)) {
            setFailure(t.invalid); return;
        }
        void perform(async () => {
            apply(await transitionOffer(businessId, resource, current.revision, action));
            setFeedback(t.updated);
        }, action === "publish" || action === "resume" ? "publication" : undefined);
    }

    const permissions = capability === "unavailable" ? undefined : capability;
    const state = current?.state;
    const actions: Transition[] = [];
    if (current && state !== "removed") {
        if (permissions?.publication) {
            actions.push("publish");
            if (state === "paused") actions.push("resume");
        }
        if (permissions?.safety.pause) actions.push("pause");
        if (permissions?.safety.withdraw) actions.push("withdraw");
        if (permissions?.safety.delete) actions.push("delete");
    }

    return <section className="space-y-3">
        {back && <button className={button} type="button" disabled={busy} onClick={() => { if (!dirty || window.confirm(t.unsaved)) back(); }}>{t.list}</button>}
        {failure && <p role="alert" className="text-veci-error">{failure}</p>}
        {feedback && <p role="status">{feedback}</p>}
        {current === undefined ? (failure ? <button className={button} type="button" onClick={() => {
            setFailure(""); setRetry(value => value + 1);
        }}>{t.retry}</button> : <p role="status">{t.loading}</p>) : <>
            <p>{t[state ?? "draft"]}{current && " · " + t.revision + " " + current.revision}{current?.hidden && " · " + t.hidden}</p>
            {permissions?.publishedRevision != null && <p>{t.publishedRevision} {permissions.publishedRevision}</p>}
            {capability === undefined && <p role="status">{t.loading}</p>}
            {capability === "unavailable" && <div role="alert">{t.capabilityUnavailable} <button type="button" className={button}
                onClick={() => { setCapability(undefined); setCapabilityRequest(value => value + 1); }}>{t.retry}</button></div>}
            {permissions && !permissions.draftManagement && <p>{t.disabled}{" "}
                <button className="underline" type="button" onClick={() => {
                    setCapability(undefined); setCapabilityRequest(value => value + 1);
                }}>{t.retry}</button>
            </p>}
            {permissions && !permissions.assetManagement && kind === "menu" && <p>{t.assetsUnavailable}</p>}
            {current?.publishedAt && <p>{t.publishedAt} <time dateTime={current.publishedAt}>{new Date(current.publishedAt).toLocaleString()}</time></p>}
            {current && "warnings" in current && current.warnings.includes("OUTSIDE_OPENING_HOURS") && <p role="status">{t.outside}</p>}
            {conflict && <div role="alert" className="space-y-2">
                <p>{t.conflict}</p>
                <button className={button} type="button" disabled={busy} onClick={() => void perform(async () => {
                    setServer(await readOffer(businessId, resource));
                })}>{t.review}</button>
                {server && <>
                    <p>{t[server.state]} · {t.revision} {server.revision}{server.hidden && " · " + t.hidden}</p>
                    <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-veci-divider p-3">{JSON.stringify(server.draft, null, 2)}</pre>
                    <button className={button} type="button" onClick={() => apply(server, true)}>{t.keep}</button>
                    <button className={button} type="button" onClick={() => { if (!dirty || window.confirm(t.unsaved)) apply(server); }}>{t.replace}</button>
                </>}
            </div>}
            {state !== "removed" && <form onSubmit={save}>
                <fieldset key={version} disabled={busy || (!permissions?.draftManagement && !dirty)} className="space-y-3">
                    {"sections" in draft
                        ? <MenuFields draft={draft} change={setDraft} t={t} />
                        : <PromotionFields draft={draft} change={setDraft} t={t} />}
                    <button className={button} type="submit" disabled={!permissions?.draftManagement || conflict || (current !== null && !dirty)}>{t.save}</button>
                </fieldset>
            </form>}
            <div className="flex flex-wrap gap-2">{actions.map(action => <button key={action} type="button" className={button}
                disabled={busy || dirty || conflict}
                onClick={() => transition(action)}>{t[action]}</button>)}</div>
        </>}
    </section>;
}
