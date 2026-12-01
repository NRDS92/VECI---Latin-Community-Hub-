import { OwnerFreelancerSchema, type OwnerFreelancer } from "@ndrs92/contracts";
import api from "../../../lib/api";

export const getFreelancersForModeration = async (): Promise<OwnerFreelancer[]> => {
  const response = await api.get<unknown>("/admin/freelancers");
  if (!response.data || typeof response.data !== "object" || !("success" in response.data) || response.data.success !== true || !("data" in response.data) || !Array.isArray(response.data.data)) throw new Error("Invalid Freelancer moderation response.");
  return response.data.data.map((item: unknown) => OwnerFreelancerSchema.parse(item));
};

const moderate = async (id: string, action: "approve" | "reject" | "block" | "restore", reason?: string) => {
  const response = await api.post<unknown>(`/admin/freelancers/${encodeURIComponent(id)}/${action}`, action === "reject" ? { reason } : undefined);
  if (!response.data || typeof response.data !== "object" || !("success" in response.data) || response.data.success !== true || !("data" in response.data)) throw new Error("Invalid Freelancer moderation response.");
  return OwnerFreelancerSchema.parse(response.data.data);
};

export const approveFreelancer = (id: string) => moderate(id, "approve");
export const rejectFreelancer = (id: string, reason: string) => moderate(id, "reject", reason);
export const blockFreelancer = (id: string) => moderate(id, "block");
export const restoreFreelancer = (id: string) => moderate(id, "restore");
