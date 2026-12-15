import {
  CommunityCommentSchema, CommunityEngagementPageSchema, CommunityPollSchema,
  CommunityPollVoteSchema, CommunityPostSchema, CreateCommunityPollSchema, type CreateCommunityPoll,
} from "@ndrs92/contracts";
import { z } from "zod";
import { api } from "../../api/clients";

const reaction = CommunityEngagementPageSchema.shape.reactions.valueType;
const basicPage = z.object({
  items: CommunityPostSchema.array(), nextCursor: z.string().optional(),
  reactions: CommunityEngagementPageSchema.shape.reactions.optional(),
});
const commentPage = z.object({ items: CommunityCommentSchema.array(), nextCursor: z.string().optional() });
const root = (id: string) => "/communities/" + encodeURIComponent(id);
const postPath = (id: string, postId: string) => root(id) + "/posts/" + encodeURIComponent(postId);
const pollPath = (id: string, postId: string) => root(id) + "/polls/" + encodeURIComponent(postId);

export type WallPage = z.infer<typeof basicPage> & Pick<z.infer<typeof CommunityEngagementPageSchema>, "pinned" | "polls"> & { engagement: boolean };

export const communityWallApi = {
  async list(id: string, cursor?: string, signal?: AbortSignal): Promise<WallPage> {
    const path = root(id) + "/posts";
    const { data } = await api.get(path, { params: { cursor, view: "engagement" }, signal });
    const page = data.data;
    if (page && typeof page === "object" && "pinned" in page) {
      return { ...CommunityEngagementPageSchema.parse(page), engagement: true };
    }
    const basic = basicPage.parse(page);
    const legacy = basic.reactions ? basic : basicPage.parse(
      (await api.get(path, { params: { cursor, view: "wall" }, signal })).data.data,
    );
    return { ...legacy, pinned: [], polls: {}, engagement: false };
  },
  async comments(id: string, postId: string, cursor?: string, signal?: AbortSignal) {
    const { data } = await api.get(postPath(id, postId) + "/comments", { params: { cursor }, signal });
    return commentPage.parse(data.data);
  },
  async like(id: string, postId: string, liked: boolean) {
    const path = postPath(id, postId) + "/like";
    const { data } = liked ? await api.put(path) : await api.delete(path);
    return reaction.parse(data.data);
  },
  async pin(id: string, postId: string, pinned: boolean) {
    const path = postPath(id, postId) + "/pin";
    if (pinned) await api.put(path);
    else await api.delete(path);
  },
  async createPoll(id: string, input: CreateCommunityPoll) {
    await api.post(root(id) + "/polls", CreateCommunityPollSchema.parse(input));
  },
  async vote(id: string, postId: string, option: number) {
    const { data } = await api.put(pollPath(id, postId) + "/vote", CommunityPollVoteSchema.parse({ option }));
    return CommunityPollSchema.parse(data.data);
  },
  async closePoll(id: string, postId: string) {
    const { data } = await api.post(pollPath(id, postId) + "/close");
    return CommunityPollSchema.parse(data.data);
  },
};
export type WallReaction = z.infer<typeof reaction>;
