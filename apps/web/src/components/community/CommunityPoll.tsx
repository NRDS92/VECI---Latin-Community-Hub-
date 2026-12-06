"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import type { CommunityPoll, CreateCommunityPoll } from "@ndrs92/contracts";
import { Button } from "@/components/ui/primitives/Button";

const field = "w-full rounded-lg border border-veci-divider bg-veci-canvas p-2 text-veci-text";

export function PollComposer({ busy, onCreate }: {
    busy: boolean;
    onCreate: (poll: CreateCommunityPoll) => Promise<void>;
}) {
    const t = useTranslations("CommunityEngagement");
    const [optionCount, setOptionCount] = useState(2);
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const deadline = String(data.get("deadline") ?? "");
        void onCreate({
            question: String(data.get("question") ?? ""),
            options: data.getAll("option").map(String),
            ...(deadline && { closesAt: new Date(deadline).toISOString() }),
        });
    }
    return <form className="space-y-3 rounded-xl border border-veci-divider p-4" onSubmit={submit}>
        <label className="block">{t("question")}
            <input name="question" required maxLength={500} className={field} disabled={busy} />
        </label>
        {Array.from({ length: optionCount }, (_, index) => <label className="block" key={index}>
            {t("option", { number: index + 1 })}
            <input name="option" required maxLength={160} className={field} disabled={busy} />
        </label>)}
        <div className="flex flex-wrap gap-2">
            {optionCount < 10 && <Button variant="secondary" disabled={busy} onClick={() => setOptionCount(optionCount + 1)}>{t("addOption")}</Button>}
            {optionCount > 2 && <Button variant="ghost" disabled={busy} onClick={() => setOptionCount(optionCount - 1)}>{t("removeOption")}</Button>}
        </div>
        <label className="block">{t("deadline")}
            <input type="datetime-local" name="deadline" className={field} disabled={busy} />
        </label>
        <Button type="submit" disabled={busy}>{t("publishPoll")}</Button>
    </form>;
}

export function PollBallot({ poll, manager, busy, onVote, onClose, onDeadline }: {
    poll: CommunityPoll; manager: boolean; busy: boolean;
    onVote: (option: number) => void; onClose: () => void; onDeadline: () => void;
}) {
    const t = useTranslations("CommunityEngagement");
    const format = useFormatter();
    const [choice, setChoice] = useState(poll.myVote);
    useEffect(() => {
        if (poll.closed || !poll.closesAt) return;
        const remaining = Date.parse(poll.closesAt) - Date.now();
        const callback = () => { if (Date.now() >= Date.parse(poll.closesAt!)) onDeadline(); };
        if (remaining > 2_147_483_647) return;
        const timer = window.setTimeout(callback, Math.max(0, remaining) + 10);
        return () => window.clearTimeout(timer);
    }, [onDeadline, poll.closed, poll.closesAt]);
    return <form className="space-y-2" onSubmit={event => {
        event.preventDefault();
        if (choice !== undefined) onVote(choice);
    }}>
        <fieldset disabled={busy || poll.closed} className="space-y-2">
            <legend className="font-semibold">{t(poll.closed ? "closed" : "poll")}</legend>
            {poll.closesAt && <p className="text-sm text-veci-muted">{t("closesOn", {
                date: format.dateTime(new Date(poll.closesAt), { dateStyle: "medium", timeStyle: "short" }),
            })}</p>}
            {poll.options.map((option, index) => <label key={option} className="flex items-start gap-2 rounded-lg bg-veci-subtle p-2">
                {!poll.closed && <input type="radio" name="vote" className="mt-1" checked={choice === index} onChange={() => setChoice(index)} />}
                <span className="min-w-0 flex-1 break-words">{option}</span>
                {poll.results && <span className="shrink-0">{t("votes", { count: poll.results[index] })}</span>}
            </label>)}
        </fieldset>
        {!poll.closed && <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy || choice === undefined || choice === poll.myVote}>{t(poll.myVote === undefined ? "vote" : "changeVote")}</Button>
            {manager && <Button variant="secondary" disabled={busy} onClick={onClose}>{t("closePoll")}</Button>}
        </div>}
    </form>;
}
