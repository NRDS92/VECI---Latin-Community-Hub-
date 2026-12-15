import { useState } from "react";
import { Alert, TextInput, View } from "react-native";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import type { CommunityPost, CommunityPoll } from "@ndrs92/contracts";
import { Button, Text, useTheme } from "../../shared/ui/primitives";
import { communityLocale } from "../discover/communities/communityDiscover.copy";
import { createCommunityComment, createCommunityPost, moderateCommunityContent, reportCommunityContent } from "./communities.api";
import { communityWallApi, type WallReaction } from "./community-wall.api";
import { communityDetailCopy } from "./community-detail.copy";
import { nextCommunityCursor } from "./community-detail.model";

export default function CommunityWall({ id, member, manager, session, checking, membershipFailed }: {
  id: string; member: boolean; manager: boolean; session: string; checking: boolean; membershipFailed: boolean;
}) {
  const copy = communityDetailCopy();
  if (!member) return <Text accessibilityLiveRegion="polite">
    {checking ? copy.loading : membershipFailed ? copy.failed : copy.wallPrivate}
  </Text>;
  return <MemberWall id={id} manager={manager} session={session} />;
}

function MemberWall({ id, manager, session }: { id: string; manager: boolean; session: string }) {
  const copy = communityDetailCopy();
  const { space } = useTheme();
  const wall = useInfiniteQuery({
    queryKey: ["community-wall", session, id], gcTime: 0, staleTime: 60_000, retry: false,
    initialPageParam: undefined as string | undefined, getNextPageParam: nextCommunityCursor,
    queryFn: ({ pageParam, signal }) => communityWallApi.list(id, pageParam, signal),
  });
  const first = wall.data?.pages[0];
  const refresh = async () => { await wall.refetch(); };
  const rows = new Map((first?.pinned ?? []).map(post => [post.id, { post, page: first!, pinned: true }]));
  for (const page of wall.data?.pages ?? []) {
    for (const post of page.items) {
      if (!rows.has(post.id)) rows.set(post.id, { post, page, pinned: false });
    }
  }

  return <View style={{ gap: space[12] }}>
    {first && <WallComposer id={id} manager={manager} polls={first.engagement} saved={refresh} />}
    {wall.isPending ? <Text accessibilityLiveRegion="polite">{copy.loading}</Text> : null}
    {!wall.isPending && !wall.isError && !rows.size && <Text variant="metadata">{copy.noPosts}</Text>}
    {Array.from(rows.values(), ({ post, page, pinned }) => <WallPost key={post.id}
      id={id} session={session} post={post} manager={manager} pinned={pinned} canPin={page.engagement}
      poll={page.polls[post.id]} reaction={page.reactions?.[post.id]} refresh={refresh} />)}
    {wall.isError && <View style={{ gap: space[8] }}><Text accessibilityLiveRegion="polite">{copy.failed}</Text>
      <Button label={copy.retry} size="small" variant="secondary" onPress={() => {
        if (wall.isFetchNextPageError) void wall.fetchNextPage({ cancelRefetch: false });
        else void refresh();
      }} /></View>}
    {wall.hasNextPage && !wall.isError && <Button label={copy.more} size="small" variant="secondary"
      loading={wall.isFetchingNextPage} onPress={() => void wall.fetchNextPage({ cancelRefetch: false })} />}
  </View>;
}

function WallInput({ value, change, placeholder, maxLength }: {
  value: string; change: (value: string) => void; placeholder: string; maxLength?: number;
}) {
  const { color, space, radius } = useTheme();
  return <TextInput value={value} onChangeText={change} placeholder={placeholder} accessibilityLabel={placeholder}
    placeholderTextColor={color.muted} maxLength={maxLength} multiline
    style={{ color: color.text, backgroundColor: color.canvas, minHeight: 48, padding: space[12],
      borderColor: color.interactiveBorder, borderWidth: 1, borderRadius: radius.md }} />;
}

function WallComposer({ id, manager, polls, saved }: { id: string; manager: boolean; polls: boolean; saved: () => Promise<void> }) {
  const copy = communityDetailCopy();
  const { color, radius, space } = useTheme();
  const [text, setText] = useState("");
  const [options, setOptions] = useState("");
  const [kind, setKind] = useState<"post" | "announcement" | "poll">("post");
  const mode = manager && (kind !== "poll" || polls) ? kind : "post";
  const choices = options.split("\n").map(option => option.trim()).filter(Boolean);
  const pollValid = choices.length >= 2 && choices.length <= 10 && choices.every(option => option.length <= 160)
    && new Set(choices.map(option => option.toLowerCase())).size === choices.length;
  const submit = useMutation({
    mutationFn: async () => {
      if (mode === "poll") await communityWallApi.createPoll(id, { question: text, options: choices });
      else await createCommunityPost(id, { type: mode, text });
    },
    onSuccess: async () => { setText(""); setOptions(""); await saved(); },
    onError: () => Alert.alert(copy.saveFailed),
  });
  const modes = polls ? ["post", "announcement", "poll"] as const : ["post", "announcement"] as const;
  return <View style={{ backgroundColor: color.surface, borderRadius: radius.lg, padding: space[12], gap: space[8] }}>
    {manager && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space[4] }}>
      {modes.map(item => <Button key={item} label={copy[item]} variant={mode === item ? "secondary" : "ghost"}
        size="small" disabled={submit.isPending} onPress={() => setKind(item)} />)}
    </View>}
    <WallInput value={text} change={setText} placeholder={mode === "poll" ? copy.question : copy.write}
      maxLength={mode === "poll" ? 500 : 10000} />
    {mode === "poll" && <WallInput value={options} change={setOptions} placeholder={copy.options} maxLength={1610} />}
    <Button label={copy.post} size="small" loading={submit.isPending}
      disabled={!text.trim() || (mode === "poll" && !pollValid)} onPress={() => submit.mutate()} />
  </View>;
}

function WallPost({ id, post, manager, pinned, canPin, poll, reaction, refresh, session }: {
  id: string; post: CommunityPost; manager: boolean; pinned: boolean; canPin: boolean;
  poll?: CommunityPoll; reaction?: WallReaction; refresh: () => Promise<void>; session: string;
}) {
  const copy = communityDetailCopy();
  const { color, radius, space } = useTheme();
  const [open, setOpen] = useState(false);
  const action = useMutation({
    mutationFn: (operation: () => Promise<unknown>) => operation(),
    onError: () => Alert.alert(copy.saveFailed),
  });
  function update(operation: () => Promise<unknown>) {
    action.mutate(async () => { await operation(); await refresh(); });
  }
  function hide() {
    Alert.alert(copy.moderate, undefined, [
      { text: copy.cancel, style: "cancel" },
      { text: copy.moderate, style: "destructive", onPress: () => update(() => moderateCommunityContent(id, "post", post.id, "hidden")) },
    ]);
  }
  return <View style={{ backgroundColor: color.surface, borderRadius: radius.lg, padding: space[12], gap: space[8] }}>
    <Text variant="controlStrong">{post.author.name}</Text>
    <Text variant="metadata">{[pinned ? copy.pinned : undefined,
      poll ? copy.poll : post.type === "announcement" ? copy.announcement : undefined,
      new Date(post.createdAt).toLocaleString(communityLocale())].filter(Boolean).join(" · ")}</Text>
    <Text>{post.text}</Text>
    {poll && <View style={{ gap: space[4] }}>
      {poll.options.map((option, index) => {
        const label = poll.results ? option + " (" + poll.results[index] + ")" : option;
        return poll.closed ? <Text key={option}>{label}</Text> : <Button key={option} label={label}
          size="small" disabled={action.isPending} variant={poll.myVote === index ? "primary" : "secondary"}
          onPress={() => update(() => communityWallApi.vote(id, post.id, index))} />;
      })}
      {poll.closed ? <Text variant="metadata">{copy.closed}</Text> : manager && <Button label={copy.closePoll} size="small"
        variant="ghost" disabled={action.isPending} onPress={() => update(() => communityWallApi.closePoll(id, post.id))} />}
    </View>}
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space[4] }}>
      {reaction && <Button label={(reaction.liked ? copy.unlike : copy.like) + " (" + reaction.count + ")"}
        variant="ghost" size="small" disabled={action.isPending}
        onPress={() => update(() => communityWallApi.like(id, post.id, !reaction.liked))} />}
      <Button label={open ? copy.hideComments : copy.comments} variant="ghost" size="small" onPress={() => setOpen(value => !value)} />
      <Button label={copy.report} variant="ghost" size="small" disabled={action.isPending} onPress={() => action.mutate(async () => {
        await reportCommunityContent(id, { targetType: "post", targetId: post.id, reason: "other" });
        Alert.alert(copy.reported);
      })} />
      {manager && canPin && <Button label={pinned ? copy.unpin : copy.pin} variant="ghost" size="small"
        disabled={action.isPending} onPress={() => update(() => communityWallApi.pin(id, post.id, !pinned))} />}
      {manager && <Button label={copy.moderate} variant="ghost" size="small" disabled={action.isPending} onPress={hide} />}
    </View>
    <WallComments id={id} postId={post.id} session={session} open={open} />
  </View>;
}

function WallComments({ id, postId, session, open }: { id: string; postId: string; session: string; open: boolean }) {
  const copy = communityDetailCopy();
  const { space } = useTheme();
  const [text, setText] = useState("");
  const query = useInfiniteQuery({
    queryKey: ["community-comments", session, id, postId], enabled: open, staleTime: 60_000, gcTime: 0, retry: false,
    initialPageParam: undefined as string | undefined, getNextPageParam: nextCommunityCursor,
    queryFn: ({ pageParam, signal }) => communityWallApi.comments(id, postId, pageParam, signal),
  });
  const submit = useMutation({
    mutationFn: () => createCommunityComment(id, postId, { text }),
    onSuccess: async () => { setText(""); await query.refetch(); },
    onError: () => Alert.alert(copy.saveFailed),
  });
  if (!open) return null;
  const comments = query.data?.pages.flatMap(page => page.items) ?? [];
  const more = () => void query.fetchNextPage({ cancelRefetch: false });
  return <View style={{ gap: space[8] }}>
    {query.isPending ? <Text>{copy.loading}</Text> : query.isError
      ? <Button label={copy.retry} size="small" variant="secondary"
        onPress={() => query.isFetchNextPageError ? more() : void query.refetch()} />
      : !comments.length && <Text variant="metadata">{copy.noComments}</Text>}
    {comments.map(comment => <View key={comment.id} style={{ gap: space[4] }}>
      <Text variant="controlStrong">{comment.author.name}</Text><Text>{comment.text}</Text>
    </View>)}
    {query.hasNextPage && !query.isError && <Button label={copy.more} size="small" variant="secondary"
      loading={query.isFetchingNextPage} onPress={more} />}
    {query.data && <><WallInput value={text} change={setText} placeholder={copy.comment} maxLength={5000} />
      <Button label={copy.send} size="small" disabled={!text.trim()} loading={submit.isPending} onPress={() => submit.mutate()} /></>}
  </View>;
}
