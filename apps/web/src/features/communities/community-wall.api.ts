import {
    CommunityCommentSchema, CommunityContentReportSchema, CommunityPostSchema,
    CreateCommunityCommentSchema, CreateCommunityContentReportSchema, CreateCommunityPostSchema,
    UpdateCommunityPostSchema, type CommunityContentReport,
    CommunityEngagementPageSchema, CommunityPollSchema, CommunityPollVoteSchema, CreateCommunityPollSchema, type CreateCommunityPoll,
} from "@ndrs92/contracts";
import { z } from "zod";
import api from "@/lib/api";

const reaction = z.object({ count: z.number().int().nonnegative(), liked: z.boolean() }).strict();
export type Reaction = z.infer<typeof reaction>;
const postPage = z.object({
    items: CommunityPostSchema.array(), nextCursor: z.string().optional(),
    reactions: z.record(z.string(), reaction).optional(),
    pinned: CommunityEngagementPageSchema.shape.pinned.optional(),
    polls: CommunityEngagementPageSchema.shape.polls.optional(),
});
const commentPage = z.object({ items: CommunityCommentSchema.array(), nextCursor: z.string().optional() });
const reportPage = z.object({
    items: CommunityContentReportSchema.array(),
    previews: z.record(z.string(), z.string()).optional(),
});

const root = (id: string) => "/communities/" + encodeURIComponent(id);
const posts = (id: string) => root(id) + "/posts";
const post = (id: string, postId: string) => posts(id) + "/" + encodeURIComponent(postId);
const reports = (id: string) => root(id) + "/reports";
type Target = Pick<CommunityContentReport, "targetId" | "targetType">;
export const reportReasons = CreateCommunityContentReportSchema.shape.reason.options;

export const wallApi = {
    async list(id: string, cursor?: string, signal?: AbortSignal, publication?: string) {
        const { data } = await api.get(posts(id), { params: { cursor, view: "engagement", publication }, signal });
        if (publication && !("pinned" in data.data)) return postPage.parse({ items: [] });
        if ("pinned" in data.data) return CommunityEngagementPageSchema.parse(data.data);
        if (data.data.reactions === undefined) {
            const legacy = await api.get(posts(id), { params: { cursor, view: "wall" }, signal });
            return postPage.parse(legacy.data.data);
        }
        return postPage.parse(data.data);
    },
    async pin(id: string, postId: string, pinned: boolean) {
        const path = post(id, postId) + "/pin";
        if (pinned) await api.put(path);
        else await api.delete(path);
    },
    async createPoll(id: string, input: CreateCommunityPoll) {
        await api.post(root(id) + "/polls", CreateCommunityPollSchema.parse(input));
    },
    async vote(id: string, postId: string, option: number) {
        const { data } = await api.put(root(id) + "/polls/" + encodeURIComponent(postId) + "/vote", CommunityPollVoteSchema.parse({ option }));
        return CommunityPollSchema.parse(data.data);
    },
    async closePoll(id: string, postId: string) {
        const { data } = await api.post(root(id) + "/polls/" + encodeURIComponent(postId) + "/close");
        return CommunityPollSchema.parse(data.data);
    },
    async create(id: string, text: string, type: "post" | "announcement") {
        const { data } = await api.post(posts(id), CreateCommunityPostSchema.parse({ text, type }));
        return CommunityPostSchema.parse(data.data);
    },
    async edit(id: string, postId: string, text: string) {
        const { data } = await api.patch(post(id, postId), UpdateCommunityPostSchema.parse({ text }));
        return CommunityPostSchema.parse(data.data);
    },
    async remove(id: string, postId: string) {
        await api.delete(post(id, postId));
    },
    async comments(id: string, postId: string, cursor?: string, signal?: AbortSignal) {
        const { data } = await api.get(post(id, postId) + "/comments", { params: { cursor }, signal });
        return commentPage.parse(data.data);
    },
    async comment(id: string, postId: string, text: string) {
        const { data } = await api.post(post(id, postId) + "/comments", CreateCommunityCommentSchema.parse({ text }));
        return CommunityCommentSchema.parse(data.data);
    },
    async like(id: string, postId: string, liked: boolean) {
        const path = post(id, postId) + "/like";
        const { data } = liked ? await api.put(path) : await api.delete(path);
        return reaction.parse(data.data);
    },
    async report(id: string, target: Target, reason: CommunityContentReport["reason"]) {
        await api.post(reports(id), CreateCommunityContentReportSchema.parse({ ...target, reason }));
    },
    async reports(id: string, signal?: AbortSignal) {
        const { data } = await api.get(reports(id), { params: { view: "wall" }, signal });
        const legacy = CommunityContentReportSchema.array().safeParse(data.data);
        return legacy.success ? { items: legacy.data, previews: undefined } : reportPage.parse(data.data);
    },
    async resolve(id: string, reportId: string, status: "resolved" | "dismissed") {
        await api.patch(reports(id) + "/" + encodeURIComponent(reportId), { status });
    },
    async moderate(id: string, target: Target, status: "hidden" | "removed") {
        await api.post(root(id) + "/moderate-content", { ...target, status });
    },
};
