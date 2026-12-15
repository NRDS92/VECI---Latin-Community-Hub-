import { api } from "../../../api/clients";
import { getBusinessFollow, setBusinessFollow } from "./businessEngagement.api";

jest.mock("../../../api/clients", () => ({ api: { request: jest.fn() } }));
const request = jest.mocked(api.request);

it.each([["get", "follow-status", undefined], ["post", "follow", true], ["delete", "follow", false]] as const)(
  "uses authenticated %s /business/:id/%s with automatic retry disabled",
  async (method, suffix, following) => {
    request.mockResolvedValueOnce({ data: { success: true, data: { businessId: "id", isFollowing: Boolean(following) } } });
    const result = await (following === undefined ? getBusinessFollow("id") : setBusinessFollow("id", following));
    expect(result.isFollowing).toBe(Boolean(following));
    expect(request).toHaveBeenLastCalledWith({ method, url: "/business/id/" + suffix, _retry: true });
  },
);
