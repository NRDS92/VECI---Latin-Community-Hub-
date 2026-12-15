import type { MyCommunity } from "@ndrs92/contracts";
import { groupMyCommunities } from "./myCommunities";

it("keeps owned, administered, joined and pending memberships in their server role groups", () => {
  const item = (id: string, membershipRole: MyCommunity["membershipRole"], membershipStatus: MyCommunity["membershipStatus"]) =>
    ({ id, membershipRole, membershipStatus }) as MyCommunity;
  const joined = item("joined", "member", "active");
  const pending = item("pending", "member", "pending");
  const owner = item("owner", "owner", "active");
  const admin = item("admin", "admin", "active");
  expect(groupMyCommunities([joined, owner, pending, admin])).toEqual([
    { group: "owned", items: [owner] },
    { group: "administered", items: [admin] },
    { group: "joined", items: [joined, pending] },
  ]);
});
