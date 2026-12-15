import { BusinessFollowStatusResponseSchema } from "@ndrs92/contracts";
import { api } from "../../../api/clients";

async function followRequest(id: string, method: "get" | "post" | "delete") {
  const suffix = method === "get" ? "follow-status" : "follow";
  const request = { method, url: "/business/" + encodeURIComponent(id) + "/" + suffix, _retry: true };
  const { data } = await api.request(request);
  const result = BusinessFollowStatusResponseSchema.parse(data).data;
  if (result.businessId !== id) throw new Error("Business follow response ID mismatch");
  return result;
}
export const getBusinessFollow = (id: string) => followRequest(id, "get");
export const setBusinessFollow = (id: string, following: boolean) => followRequest(id, following ? "post" : "delete");
