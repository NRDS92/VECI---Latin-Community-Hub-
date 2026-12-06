"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import axios from "axios";
import { Heart, UserRound } from "lucide-react";
import { COMMUNITY_PIN_LIMIT, type CommunityPoll, type CommunityComment, type CommunityContentReport, type CommunityPost, type MembershipRequest } from "@ndrs92/contracts";
import { Button } from "@/components/ui/primitives/Button";
import { Link } from "@/i18n/navigation";
import { reportReasons, wallApi, type Reaction } from "@/features/communities/community-wall.api";

import { PollBallot, PollComposer } from "./CommunityPoll";

const fieldStyle = "w-full rounded-lg border border-veci-divider bg-veci-canvas p-3 text-veci-text";
const cardStyle = "space-y-3 rounded-xl border border-veci-divider bg-veci-surface p-4";
type RecheckAccess = (error: unknown) => void;

function useAction(onError: RecheckAccess) {
    const running = useRef(false);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    async function run(action: () => Promise<void>) {
        if (running.current) return;
        running.current = true;
        setBusy(true);
        setFailed(false);
        try {
            await action();
        } catch (error) {
            setFailed(true);
            onError(error);
        } finally {
            running.current = false;
            setBusy(false);
        }
    }
    return { run, busy, failed };
}

export default function CommunityWall({ communityId, userId, membership, checking, focusedPost, slug }: {
    communityId: string; userId?: string; membership?: MembershipRequest; checking: boolean; focusedPost?: string; slug?: string;
}) {
    const t = useTranslations("CommunityWall");
    const [revoked, setRevoked] = useState(false);
    const recheckAccess = useCallback((error: unknown) => {
        if (axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)) setRevoked(true);
    }, []);
    if (checking) return <p role="status">{t("loading")}</p>;
    if (!userId) return <p>{t("signInToRead")} <Link href="/login" className="text-veci-action underline">{t("signIn")}</Link></p>;
    if (membership?.status !== "active" || revoked) return <p>{t("membersOnly")}</p>;
    return <MemberFeed communityId={communityId} focusedPost={focusedPost} slug={slug} userId={userId} manager={membership.role === "owner" || membership.role === "admin"} onError={recheckAccess} />;
}

function MemberFeed({ communityId, userId, manager, onError, focusedPost, slug }: {
    communityId: string; userId: string; manager: boolean; onError: RecheckAccess; focusedPost?: string; slug?: string;
}) {
    const t = useTranslations("CommunityWall");
    const engagement = useTranslations("CommunityEngagement");
    const inbox = useTranslations("CommunityInbox");
    const [posts, setPosts] = useState<CommunityPost[]>();
    const [pinned, setPinned] = useState<CommunityPost[]>();
    const [polls, setPolls] = useState<Record<string, CommunityPoll>>({});
    const [pollComposer, setPollComposer] = useState(false);
    const [pinLimit, setPinLimit] = useState(false);
    const [reactions, setReactions] = useState<Record<string, Reaction>>({});
    const [nextCursor, setNextCursor] = useState<string>();
    const [reportsOpen, setReportsOpen] = useState(false);
    const [canReact, setCanReact] = useState(false);
    const [initialError, setInitialError] = useState(false);
    const [retry, setRetry] = useState(0);
    const composer = useRef<HTMLDivElement>(null);
    const [reportVersion, setReportVersion] = useState(0);
    const read = useAction(onError);
    const write = useAction(onError);
    const request = useRef<AbortController | null>(null);
    const refresh = useCallback(() => setRetry(value => value + 1), []);
    useEffect(() => () => request.current?.abort(), []);

    useEffect(() => {
        const controller = new AbortController();
        wallApi.list(communityId, undefined, controller.signal, focusedPost).then(page => {
            if (controller.signal.aborted) return;
            setPosts(page.items);
            setPinned(page.pinned);
            setPolls(page.polls ?? {});
            setReactions(page.reactions ?? {});
            setCanReact(page.reactions !== undefined);
            setNextCursor(page.nextCursor);
        }).catch(error => {
            if (controller.signal.aborted) return;
            if (focusedPost && axios.isAxiosError(error) && error.response?.status === 404) {
                setPosts([]);
                return;
            }
            setInitialError(true);
            onError(error);
        });
        return () => controller.abort();
    }, [communityId, focusedPost, onError, retry]);

    function load(cursor: string) {
        void read.run(async () => {
            const controller = new AbortController();
            request.current = controller;
            try {
                const page = await wallApi.list(communityId, cursor, controller.signal);
                if (controller.signal.aborted) return;
                setPosts(current => Array.from(new Map([...(current ?? []), ...page.items].map(post => [post.id, post])).values()));
                setPinned(page.pinned);
                setPolls(current => ({ ...current, ...page.polls }));
                setReactions(current => ({ ...current, ...page.reactions }));
                setNextCursor(page.nextCursor);
            } catch (error) {
                if (!controller.signal.aborted) throw error;
            }
        });
    }

    function updatePost(updated: CommunityPost) {
        setPosts(current => current?.map(item => item.id === updated.id ? updated : item));
        setPinned(current => current?.map(item => item.id === updated.id ? updated : item));
    }

    function removePost(id: string) {
        setPosts(current => current?.filter(item => item.id !== id));
        setPinned(current => current?.filter(item => item.id !== id));
    }

    const orderedPosts = posts && [...(pinned ?? []), ...posts.filter(post => !pinned?.some(item => item.id === post.id))];
    return <div className="space-y-4">
        <h2 className="text-xl font-semibold">{t("title")}</h2>
        {focusedPost && slug && <Link href={"/communities/" + encodeURIComponent(slug)} className="text-veci-action underline">{inbox("back")}</Link>}
        {!focusedPost && manager && pinned && <Button variant="secondary" aria-expanded={pollComposer} onClick={() => setPollComposer(!pollComposer)}>{engagement("createPoll")}</Button>}
        {manager && pollComposer && <PollComposer busy={write.busy || read.busy} onCreate={poll => write.run(async () => {
            await wallApi.createPoll(communityId, poll);
            setPollComposer(false);
            refresh();
        })} />}
        {pinLimit && <p role="alert">{engagement("pinLimit", { count: COMMUNITY_PIN_LIMIT })}</p>}
        {manager && <Button variant="secondary" aria-expanded={reportsOpen} onClick={() => setReportsOpen(!reportsOpen)}>{t("reports")}</Button>}
        {reportsOpen && <Reports key={reportVersion} communityId={communityId} onError={onError}
            onModerated={(type, id) => {
                if (type === "post") removePost(id);
                else setReportVersion(value => value + 1);
            }} />}
        {posts && !focusedPost && <div ref={composer}><TextForm label={t("newPost")} submitLabel={t("publish")} maxLength={10000} busy={write.busy || read.busy}
            onSubmit={(text, announcement) => write.run(async () => {
                const created = await wallApi.create(communityId, text, announcement ? "announcement" : "post");
                setPosts(current => [created, ...(current ?? [])]);
                if (canReact) setReactions(current => ({ ...current, [created.id]: { count: 0, liked: false } }));
                composer.current?.querySelector("form")?.reset();
            })}
            announcementLabel={manager ? t("announcement") : undefined} failed={write.failed} /></div>}
        {initialError && <><p role="alert">{t("loadError")}</p><Button variant="secondary" onClick={() => {
            setInitialError(false);
            setRetry(value => value + 1);
        }}>{t("retry")}</Button></>}
        {((!posts && !initialError) || read.busy) && <p role="status">{t("loading")}</p>}
        {read.failed && <p role="alert">{t("loadError")}</p>}
        {orderedPosts?.length === 0 && <p>{focusedPost ? inbox("unavailable") : t("empty")}</p>}
        {orderedPosts?.map(post => <WallPost key={post.id + ":" + reportVersion} post={post} manager={manager} own={post.authorId === userId}
            onError={onError} reaction={reactions[post.id]} onReaction={value => setReactions(current => ({ ...current, [post.id]: value }))}
            onUpdate={updatePost} onRemove={() => removePost(post.id)}
            poll={polls[post.id]} pinned={pinned?.some(item => item.id === post.id)} onDeadline={refresh}
            onPollUpdate={poll => setPolls(current => ({ ...current, [post.id]: poll }))}
            onPin={!focusedPost && manager && pinned ? isPinned => write.run(async () => {
                setPinLimit(false);
                try {
                    await wallApi.pin(communityId, post.id, isPinned);
                    refresh();
                } catch (error) {
                    if (axios.isAxiosError(error) && error.response?.data?.code === "PIN_LIMIT_REACHED") setPinLimit(true);
                    else throw error;
                }
            }) : undefined}
            pinBusy={write.busy || read.busy}
            onReport={() => { if (reportsOpen) setReportVersion(value => value + 1); }} />)}
        {nextCursor && <Button variant="secondary" disabled={read.busy || write.busy} onClick={() => load(nextCursor)}>
            {read.failed ? t("retry") : t("morePosts")}
        </Button>}
    </div>;
}

function TextForm({ label, submitLabel, initial = "", maxLength, busy, failed, onSubmit, announcementLabel, children }: {
    label: string; submitLabel: string; initial?: string; maxLength: number; busy: boolean; failed: boolean;
    onSubmit: (text: string, announcement: boolean) => Promise<void>; announcementLabel?: string; children?: ReactNode;
}) {
    const t = useTranslations("CommunityWall");
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const text = String(data.get("text") ?? "").trim();
        if (text) await onSubmit(text, data.has("announcement"));
    }
    return <form className="space-y-2" onSubmit={submit}>
        <label className="block font-medium">{label}
            <textarea required rows={3} className={fieldStyle + " mt-1"} name="text" disabled={busy} defaultValue={initial} maxLength={maxLength} />
        </label>
        {announcementLabel && <label className="flex items-center gap-2"><input type="checkbox" name="announcement" />{announcementLabel}</label>}
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy}>{submitLabel}</Button>{children}</div>
        {failed && <p role="alert">{t("actionError")}</p>}
    </form>;
}

function Author({ author, createdAt }: Pick<CommunityPost, "author" | "createdAt">) {
    const format = useFormatter();
    return <header className="flex items-center gap-3">
        <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-veci-subtle text-veci-muted">
            {author.profileImage ? <img src={author.profileImage} alt="" className="size-full object-cover" loading="lazy" referrerPolicy="no-referrer" /> : <UserRound aria-hidden="true" size={18} />}
        </div>
        <div className="min-w-0">
            <p className="break-words font-semibold">{author.name}</p>
            <time className="text-sm text-veci-muted" dateTime={createdAt}>{format.dateTime(new Date(createdAt), { dateStyle: "medium", timeStyle: "short" })}</time>
        </div>
    </header>;
}

function WallPost({ post, manager, own, reaction, onReaction, onUpdate, onRemove, onError, onReport, poll, pinned, onPin, pinBusy, onPollUpdate, onDeadline }: {
    post: CommunityPost; manager: boolean; own: boolean; reaction?: Reaction;
    onReaction: (value: Reaction) => void; onUpdate: (post: CommunityPost) => void;
    onRemove: () => void; onError: RecheckAccess; onReport: () => void;
    poll?: CommunityPoll; pinned?: boolean; onPin?: (pinned: boolean) => Promise<void>; pinBusy: boolean;
    onPollUpdate: (poll: CommunityPoll) => void; onDeadline: () => void;
}) {
    const t = useTranslations("CommunityWall");
    const engagement = useTranslations("CommunityEngagement");
    const action = useAction(onError);
    const [editing, setEditing] = useState(false);
    const [comments, setComments] = useState(false);
    const id = post.communityId;
    async function remove() {
        if (!window.confirm(t("confirmRemove"))) return;
        await action.run(async () => {
            await wallApi.remove(id, post.id);
            onRemove();
        });
    }
    return <article className={cardStyle}>
        <Author author={post.author} createdAt={post.createdAt} />
        {pinned && <p className="text-sm font-semibold text-veci-action">{engagement("pinned")}</p>}
        {post.type === "announcement" && <p className="text-sm font-semibold text-veci-action">{t("announcement")}</p>}
        {editing ? <TextForm label={t("editPost")} submitLabel={t("save")} maxLength={10000} initial={post.text}
            busy={action.busy} failed={action.failed} onSubmit={text => action.run(async () => {
                onUpdate(await wallApi.edit(id, post.id, text));
                setEditing(false);
            })}>
            <Button variant="secondary" disabled={action.busy} onClick={() => setEditing(false)}>{t("cancel")}</Button>
        </TextForm> : <p className="whitespace-pre-wrap break-words">{post.text}</p>}
        {poll && <PollBallot poll={poll} manager={manager} busy={action.busy} onDeadline={onDeadline}
            onVote={option => action.run(async () => {
                try {
                    onPollUpdate(await wallApi.vote(id, post.id, option));
                } catch (error) {
                    if (axios.isAxiosError(error) && error.response?.data?.code === "POLL_CLOSED") onDeadline();
                    else throw error;
                }
            })}
            onClose={() => {
                if (window.confirm(engagement("confirmClose"))) {
                    void action.run(async () => onPollUpdate(await wallApi.closePoll(id, post.id)));
                }
            }} />}
        <div className="flex flex-wrap items-center gap-2">
            {onPin && <Button variant="secondary" disabled={pinBusy || action.busy} onClick={() => onPin(!pinned)}>
                {engagement(pinned ? "unpin" : "pin")}
            </Button>}
            {reaction && <Button variant={reaction.liked ? "primary" : "secondary"} disabled={action.busy} aria-pressed={reaction.liked}
                onClick={() => action.run(async () => onReaction(await wallApi.like(id, post.id, !reaction.liked)))}>
                <Heart aria-hidden="true" size={16} /> {t("likes", { count: reaction.count })}
            </Button>}
            <Button variant="secondary" aria-expanded={comments} onClick={() => setComments(!comments)}>{t("comments")}</Button>
            {own && !poll && !editing && (post.type !== "announcement" || manager) && <Button variant="ghost" onClick={() => setEditing(true)}>{t("edit")}</Button>}
            {(own || manager) && <Button variant="ghost" disabled={action.busy} onClick={remove}>{t("remove")}</Button>}
        </div>
        {!editing && action.failed && <p role="alert">{t("actionError")}</p>}
        <ReportControl communityId={id} targetId={post.id} targetType="post" onError={onError} onReport={onReport} />
        {comments && <Comments communityId={id} postId={post.id} onError={onError} onReport={onReport} />}
    </article>;
}

function Comments({ communityId, postId, onError, onReport }: {
    communityId: string; postId: string; onError: RecheckAccess; onReport: () => void;
}) {
    const t = useTranslations("CommunityWall");
    const [items, setItems] = useState<CommunityComment[]>();
    const [nextCursor, setCursor] = useState<string>();
    const [submitted, setSubmitted] = useState<CommunityComment[]>([]);
    const [failed, setFailed] = useState(false);
    const [retry, setRetry] = useState(0);
    const read = useAction(onError);
    const write = useAction(onError);
    const formRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const controller = new AbortController();
        wallApi.comments(communityId, postId, undefined, controller.signal).then(page => {
            if (controller.signal.aborted) return;
            setItems(page.items);
            setCursor(page.nextCursor);
            setFailed(false);
        }).catch(error => {
            if (controller.signal.aborted) return;
            setFailed(true);
            if (axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)) onError(error);
        });
        return () => controller.abort();
    }, [communityId, onError, postId, retry]);

    return <section className="space-y-3 border-t border-veci-divider pt-3">
        {failed ? <><p role="alert">{t("loadError")}</p><Button variant="secondary" onClick={() => { setFailed(false); setRetry(current => current + 1); }}>{t("retry")}</Button></>
            : !items ? <p role="status">{t("loading")}</p> : items.length === 0 && <p>{t("noComments")}</p>}
        {items && [...items, ...submitted.filter(comment => !items.some(item => item.id === comment.id))].map(comment => <article key={comment.id} className="space-y-2 rounded-lg bg-veci-subtle p-3">
            <Author author={comment.author} createdAt={comment.createdAt} />
            <p className="whitespace-pre-wrap break-words">{comment.text}</p>
            <ReportControl communityId={communityId} targetId={comment.id} targetType="comment" onError={onError} onReport={onReport} />
        </article>)}
        {read.failed && <p role="alert">{t("loadError")}</p>}
        {nextCursor && <Button variant="secondary" disabled={read.busy || write.busy} onClick={() => read.run(async () => {
            const page = await wallApi.comments(communityId, postId, nextCursor);
            setItems(current => [...(current ?? []), ...page.items]);
            setCursor(page.nextCursor);
        })}>{t("moreComments")}</Button>}
        {items && <div ref={formRef}><TextForm label={t("newComment")} submitLabel={t("comment")} maxLength={5000} busy={write.busy || read.busy}
            failed={write.failed} onSubmit={text => write.run(async () => {
                const created = await wallApi.comment(communityId, postId, text);
                setSubmitted(current => [...current, created]);
                formRef.current?.querySelector("form")?.reset();
            })} /></div>}
    </section>;
}

function ReportControl({ communityId, targetType, targetId, onError, onReport }: {
    communityId: string; targetType: "post" | "comment"; targetId: string; onError: RecheckAccess; onReport: () => void;
}) {
    const t = useTranslations("CommunityWall");
    const action = useAction(onError);
    const [open, setOpen] = useState(false);
    const [reported, setReported] = useState(false);
    return reported ? <p role="status" className="text-sm">{t("reported")}</p> : <div className="space-y-2">
        <Button variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{t("report")}</Button>
        {open && <form className="space-y-2" onSubmit={event => {
            event.preventDefault();
            const reason = reportReasons.find(value => value === new FormData(event.currentTarget).get("reason"));
            if (reason) void action.run(async () => {
                await wallApi.report(communityId, { targetType, targetId }, reason);
                setReported(true);
                onReport();
            });
        }}>
            <label className="block">{t("reason")}
                <select required name="reason" className={fieldStyle + " mt-1"} defaultValue="">
                    <option value="" disabled>{t("chooseReason")}</option>
                    {reportReasons.map(reason => <option key={reason} value={reason}>{t("reasons." + reason)}</option>)}
                </select>
            </label>
            <Button type="submit" disabled={action.busy}>{t("submitReport")}</Button>
            {action.failed && <p role="alert">{t("actionError")}</p>}
        </form>}
    </div>;
}

function Reports({ communityId, onError, onModerated }: {
    communityId: string; onError: RecheckAccess; onModerated: (type: "post" | "comment", id: string) => void;
}) {
    const t = useTranslations("CommunityWall");
    const action = useAction(onError);
    const [page, setPage] = useState<Awaited<ReturnType<typeof wallApi.reports>>>();
    const [failed, setFailed] = useState(false);
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        wallApi.reports(communityId, controller.signal).then(value => {
            if (!controller.signal.aborted) setPage(value);
        }).catch(error => {
            if (controller.signal.aborted) return;
            setFailed(true);
            onError(error);
        });
        return () => controller.abort();
    }, [communityId, onError, retry]);

    function resolve(report: CommunityContentReport, status: "resolved" | "dismissed") {
        return action.run(async () => {
            await wallApi.resolve(communityId, report.id, status);
            setPage(current => current && ({ ...current, items: current.items.filter(item => item.id !== report.id) }));
        });
    }

    function moderate(report: CommunityContentReport, status: "hidden" | "removed") {
        if (!window.confirm(t(status === "hidden" ? "confirmHide" : "confirmRemove"))) return;
        void action.run(async () => {
            await wallApi.moderate(communityId, { targetType: report.targetType, targetId: report.targetId }, status);
            onModerated(report.targetType, report.targetId);
            setPage(current => current && ({
                ...current,
                previews: current.previews && Object.fromEntries(
                    Object.entries(current.previews).filter(([id]) => !current.items.some(item =>
                        item.id === id && item.targetType === report.targetType && item.targetId === report.targetId)),
                ),
            }));
        });
    }

    return <section className={cardStyle}>
        <h3 className="font-semibold">{t("reports")}</h3>
        {failed ? <><p role="alert">{t("loadError")}</p><Button variant="secondary" onClick={() => { setFailed(false); setRetry(value => value + 1); }}>{t("retry")}</Button></>
            : !page ? <p role="status">{t("loading")}</p> : page.items.length === 0 && <p>{t("noReports")}</p>}
        {action.failed && <p role="alert">{t("actionError")}</p>}
        {page?.items.map(report => <article key={report.id} className="space-y-2 rounded-lg bg-veci-subtle p-3">
            <p className="font-medium">{t("targets." + report.targetType)} · {t("reasons." + report.reason)}</p>
            {page.previews?.[report.id] ? <p className="whitespace-pre-wrap break-words">{page.previews[report.id]}</p> : <p className="text-sm text-veci-muted">{t("previewUnavailable")}</p>}
            <div className="flex flex-wrap gap-2">
                {(page.previews === undefined || report.id in page.previews) && <>
                    <Button disabled={action.busy} variant="secondary" onClick={() => moderate(report, "hidden")}>{t("hide")}</Button>
                    <Button disabled={action.busy} variant="secondary" onClick={() => moderate(report, "removed")}>{t("remove")}</Button>
                </>}
                <Button disabled={action.busy} variant="ghost" onClick={() => resolve(report, "resolved")}>{t("resolve")}</Button>
                <Button disabled={action.busy} variant="ghost" onClick={() => resolve(report, "dismissed")}>{t("dismiss")}</Button>
            </div>
        </article>)}
    </section>;
}
