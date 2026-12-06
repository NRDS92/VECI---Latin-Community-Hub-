"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import axios from "axios";
import type { MembershipRequest, PublicCommunity, PublicEvent } from "@ndrs92/contracts";
import { UsersRound } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/primitives/Button";
import EventCard from "@/components/events/EventCard";
import CommunityWall from "./CommunityWall";
import { communityService } from "@/features/communities/community.service";
import { Link } from "@/i18n/navigation";
import { groupCommunityEvents } from "@/features/communities/community-events";

const tabs = ["wall", "events", "about"] as const;
type Tab = typeof tabs[number];

export default function CommunityProfile({ community, events, now, eventsError, about, focusedPost }: {
    community: PublicCommunity;
    events: PublicEvent[];
    now: number;
    eventsError: boolean;
    about: ReactNode;
    focusedPost?: string;
}) {
    const t = useTranslations("CommunityProfile");
    const directory = useTranslations("CommunityDiscover");
    const { user, loading } = useAuth();
    const [active, setActive] = useState<Tab>(focusedPost ? "wall" : "about");
    const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
    const [memberCount, setMemberCount] = useState(community.memberCount);
    const [viewer, setViewer] = useState<{ id: string; membership: MembershipRequest }>();
    const membership = user && viewer?.id === user._id ? viewer.membership : undefined;

    function navigateTabs(event: KeyboardEvent<HTMLButtonElement>, tab: Tab) {
        const index = tabs.indexOf(tab);
        const next = event.key === "Home" ? 0
            : event.key === "End" ? tabs.length - 1
                : event.key === "ArrowRight" ? (index + 1) % tabs.length
                    : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length : null;
        if (next === null) return;
        event.preventDefault();
        setActive(tabs[next]);
        tabRefs.current[tabs[next]]?.focus();
    }

    return (
        <main className="min-h-screen bg-veci-canvas px-4 pb-16 pt-24 text-veci-text sm:px-6">
            <article className="mx-auto max-w-6xl">
                <Link href="/communities" className="text-sm font-semibold text-veci-action underline">{directory("viewAll")}</Link>
                <header className="mt-4 overflow-hidden rounded-3xl border border-veci-divider bg-veci-surface">
                    <div className="h-40 bg-veci-subtle sm:h-64 lg:h-80">
                        {(community.images.cover || community.images.profile) && <img alt="" src={community.images.cover || community.images.profile} className="h-full w-full object-cover" />}
                    </div>
                    <div className="relative flex flex-wrap items-end justify-between gap-5 p-4 pt-12 sm:p-6 sm:pt-14">
                        <div className="absolute -top-8 grid size-16 place-items-center overflow-hidden rounded-2xl border-4 border-veci-surface bg-veci-subtle text-veci-muted sm:-top-10 sm:size-20">
                            {community.images.profile ? <img alt="" src={community.images.profile} className="h-full w-full object-cover" /> : <UsersRound aria-hidden="true" size={28} />}
                        </div>
                        <div className="min-w-0">
                            <h1 className="break-words text-3xl font-semibold sm:text-4xl">{community.name}</h1>
                            <p className="mt-1 text-veci-muted">{directory("displayLocation", { cityId: community.cityId, country: community.country })}</p>
                            <p aria-live="polite" className="mt-1 text-sm text-veci-muted">{directory("members", { count: memberCount })}</p>
                        </div>
                        {loading ? <p role="status">{t("checking")}</p> : user ? (
                            <MembershipControls key={user._id + ":" + community.id} community={community} userId={user._id} onCount={setMemberCount} onMembership={setViewer} />
                        ) : <Link className="font-semibold text-veci-action underline" href="/login">{t("signIn")}</Link>}
                    </div>
                </header>

                <div role="tablist" aria-label={t("sections")} className="mt-6 grid grid-cols-3 gap-1 rounded-xl border border-veci-divider bg-veci-surface p-1">
                    {tabs.map(tab => (
                        <Button key={tab} role="tab" id={"community-tab-" + tab} aria-controls={"community-panel-" + tab}
                            aria-selected={active === tab} tabIndex={active === tab ? 0 : -1}
                            ref={element => { tabRefs.current[tab] = element; }}
                            variant={active === tab ? "primary" : "ghost"} onClick={() => setActive(tab)}
                            onKeyDown={event => navigateTabs(event, tab)}>
                            {t(tab)}
                        </Button>
                    ))}
                </div>
                {tabs.map(tab => (
                    <section key={tab} id={"community-panel-" + tab} role="tabpanel" aria-labelledby={"community-tab-" + tab}
                        tabIndex={0} hidden={active !== tab} className="mt-6 rounded-2xl border border-veci-divider bg-veci-surface p-4 sm:p-6">
                        {tab === "wall" ? (active === "wall" && <CommunityWall communityId={community.id} focusedPost={focusedPost} slug={community.slug} userId={user?._id}
                            key={community.id + ":" + user?._id + ":" + membership?.status + ":" + membership?.role} membership={membership} checking={loading || Boolean(user && viewer?.id !== user._id)} />)
                            : tab === "events" ? <CommunityEvents events={events} now={now} failed={eventsError} /> : about}
                    </section>
                ))}
            </article>
        </main>
    );
}

function MembershipControls({ community, userId, onCount, onMembership }: {
    community: PublicCommunity; userId: string; onCount: (count: number) => void;
    onMembership: (viewer: { id: string; membership: MembershipRequest }) => void;
}) {
    const t = useTranslations("CommunityProfile");
    const [view, setView] = useState<Awaited<ReturnType<typeof communityService.getMembership>>>();
    const [problem, setProblem] = useState<"unavailable" | "membershipError" | "actionFailed" | "refreshFailed">();
    const [attempt, setAttempt] = useState(0);
    const [working, setWorking] = useState(false);
    const submitting = useRef(false);

    useEffect(() => {
        if (view || problem) onMembership({ id: userId, membership: view?.membership ?? { communityId: community.id, status: "none" } });
    }, [community.id, onMembership, problem, userId, view]);

    useEffect(() => {
        const controller = new AbortController();
        communityService.getMembership(community.id, controller.signal).then(async result => {
            if (controller.signal.aborted) return;
            setView(result);
            if (result.memberCount !== undefined) onCount(result.memberCount);
            else if (attempt > 0) {
                try {
                    const count = await communityService.getMemberCount(community.slug, controller.signal);
                    if (!controller.signal.aborted) onCount(count);
                } catch {
                    if (!controller.signal.aborted) setProblem("refreshFailed");
                }
            }
        }).catch(error => {
            if (controller.signal.aborted) return;
            setProblem(axios.isAxiosError(error) && [403, 404].includes(error.response?.status ?? 0) ? "unavailable" : "membershipError");
        });
        return () => controller.abort();
    }, [attempt, community.id, community.slug, onCount]);

    async function change(action: "join" | "leave" | "cancel") {
        if (submitting.current || !view || problem === "unavailable") return;
        submitting.current = true;
        setWorking(true);
        setProblem(undefined);
        try {
            let membership: MembershipRequest;
            if (action === "join") membership = await communityService.join(community.id);
            else {
                if (action === "leave") await communityService.leave(community.id);
                else await communityService.cancelMembershipRequest(community.id);
                membership = { communityId: community.id, status: "none" };
            }
            setView({ ...view, membership });
            try {
                const current = await communityService.getMembership(community.id);
                setView(current);
                onCount(current.memberCount ?? await communityService.getMemberCount(community.slug));
            } catch {
                setProblem("refreshFailed");
            }
        } catch (error) {
            if (axios.isAxiosError<{ code?: string }>(error) && error.response?.data?.code === "MEMBERSHIP_BANNED") {
                setView({ ...view, membership: { communityId: community.id, status: "banned" } });
            } else if (axios.isAxiosError(error) && [401, 403, 404].includes(error.response?.status ?? 0)) {
                setView(undefined);
                setProblem("unavailable");
            } else setProblem("actionFailed");
        } finally {
            submitting.current = false;
            setWorking(false);
        }
    }

    if (!view) return problem ? (
        <div className="space-y-2"><p role="alert">{t(problem)}</p>
            {problem === "membershipError" && <Button variant="secondary" onClick={() => { setProblem(undefined); setAttempt(value => value + 1); }}>{t("retry")}</Button>}
        </div>
    ) : <p role="status">{t("checking")}</p>;

    const { status, role } = view.membership;
    const manager = status === "active" && (role === "owner" || role === "admin");
    return (
        <div className="space-y-2">
            {status !== "none" && <p role="status" className="text-sm text-veci-muted">{t("membership." + status)}</p>}
            {problem && <p role="alert">{t(problem)}</p>}
            {problem === "refreshFailed" && <Button variant="ghost" onClick={() => { setView(undefined); setProblem(undefined); setAttempt(value => value + 1); }}>{t("retry")}</Button>}
            <div className="flex flex-wrap items-center gap-3">
                {(status === "none" || status === "rejected") && <Button disabled={working} onClick={() => change("join")}>{t(view.policy === "open" ? "join" : view.policy === "approval" ? "request" : "joinOrRequest")}</Button>}
                {status === "pending" && <Button variant="secondary" disabled={working} onClick={() => change("cancel")}>{t("cancelRequest")}</Button>}
                {status === "active" && role !== "owner" && <Button variant="secondary" disabled={working} onClick={() => change("leave")}>{t("leave")}</Button>}
                {manager && (
                    <>
                        <Link className="font-semibold text-veci-action underline" href={"/user/myCommunities/" + encodeURIComponent(community.id) + "#membership-management"}>{t("manage")}</Link>
                        <Link className="font-semibold text-veci-action underline" href={"/create/event?community=" + encodeURIComponent(community.id)}>{t("createEvent")}</Link>
                    </>
                )}
            </div>
        </div>
    );
}

function CommunityEvents({ events, now, failed }: { events: PublicEvent[]; now: number; failed: boolean }) {
    const t = useTranslations("CommunityProfile");
    const locale = useLocale();
    const labels = useTranslations("EventManagement");
    const { current, completed } = groupCommunityEvents(events, now);
    if (failed) return <p role="alert">{t("eventsError")}</p>;
    if (!current.length && !completed.length) return <p>{t("noEvents")}</p>;

    return (
        <div className="space-y-8">
            {([["upcoming", current], ["completed", completed]] as const).map(([label, items]) => items.length > 0 && (
                <section key={label}>
                    <h2 className="mb-3 text-xl font-semibold">{t(label)}</h2>
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map(({ id, ...event }) => <li key={id} className="min-h-48 min-w-0"><EventCard event={{ ...event, _id: id }} dateLocale={locale} categoryLabel={labels("categories." + event.category)} /></li>)}
                    </ul>
                </section>
            ))}
        </div>
    );
}
