import { api } from "../../api/clients";
import { communityWallApi } from "./community-wall.api";

jest.mock("../../api/clients", () => ({ api: { get: jest.fn(), put: jest.fn(), delete: jest.fn(), post: jest.fn() } }));
const get = jest.mocked(api.get);
beforeEach(() => jest.clearAllMocks());

test("preserves the server cursor and negotiated engagement capabilities", async () => {
  get.mockResolvedValueOnce({ data: { data: { items: [], pinned: [], polls: {}, reactions: {}, nextCursor: "next" } } });
  await expect(communityWallApi.list("community", "prior")).resolves.toMatchObject({ engagement: true, nextCursor: "next" });
  expect(get).toHaveBeenCalledWith("/communities/community/posts", { params: { cursor: "prior", view: "engagement" }, signal: undefined });
});

test("keeps legacy reactions without enabling pins or poll creation", async () => {
  get.mockResolvedValueOnce({ data: { data: { items: [] } } })
    .mockResolvedValueOnce({ data: { data: { items: [], reactions: {} } } });
  await expect(communityWallApi.list("community")).resolves.toMatchObject({ engagement: false, pinned: [], polls: {}, reactions: {} });
  expect(get).toHaveBeenLastCalledWith("/communities/community/posts", { params: { cursor: undefined, view: "wall" }, signal: undefined });
});

test("forwards comment cursors and validates the response", async () => {
  get.mockResolvedValueOnce({ data: { data: { items: [], nextCursor: "next" } } });
  await expect(communityWallApi.comments("community", "post", "prior")).resolves.toEqual({ items: [], nextCursor: "next" });
  expect(get).toHaveBeenCalledWith("/communities/community/posts/post/comments", { params: { cursor: "prior" }, signal: undefined });
});

test("validates poll input before issuing a write", async () => {
  await expect(communityWallApi.createPoll("community", { question: "Choose", options: ["One", "one"] })).rejects.toThrow();
  expect(api.post).not.toHaveBeenCalled();
});
