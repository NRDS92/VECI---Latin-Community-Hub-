import type { MyCommunity } from "@ndrs92/contracts";

export function groupMyCommunities(items: MyCommunity[]) {
  const groups = [
    { group: "owned", items: [] as MyCommunity[] },
    { group: "administered", items: [] as MyCommunity[] },
    { group: "joined", items: [] as MyCommunity[] },
  ] as const;
  for (const item of items) {
    groups[item.membershipRole === "owner" ? 0 : item.membershipRole === "admin" ? 1 : 2].items.push(item);
  }
  return groups;
}
