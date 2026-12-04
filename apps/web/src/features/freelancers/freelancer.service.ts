import {
  CreateFreelancerRequestSchema,
  OwnerFreelancerResponseSchema,
  OwnerFreelancersResponseSchema,
  PublicFreelancerResponseSchema,
  UpdateFreelancerRequestSchema,
  type CreateFreelancerRequest,
  type OwnerFreelancer,
  type PublicFreelancer,
  type UpdateFreelancerRequest,
} from "@ndrs92/contracts";
import api from "@/lib/api";

export const freelancerService = {
  async create(input: CreateFreelancerRequest): Promise<OwnerFreelancer> {
    const response = await api.post<unknown>("/freelancers", CreateFreelancerRequestSchema.parse(input));
    return OwnerFreelancerResponseSchema.parse(response.data).data;
  },
  async update(id: string, input: UpdateFreelancerRequest): Promise<OwnerFreelancer> {
    const payload = UpdateFreelancerRequestSchema.parse(input);
    const response = await api.patch<unknown>(`/freelancers/${encodeURIComponent(id)}`, payload);
    return OwnerFreelancerResponseSchema.parse(response.data).data;
  },
  async mine(): Promise<OwnerFreelancer[]> {
    const response = await api.get<unknown>("/freelancers/me");
    return OwnerFreelancersResponseSchema.parse(response.data).data;
  },
  async owner(id: string): Promise<OwnerFreelancer> {
    const response = await api.get<unknown>(`/freelancers/${encodeURIComponent(id)}`);
    return OwnerFreelancerResponseSchema.parse(response.data).data;
  },
  async delete(id: string): Promise<void> {
    await api.delete(`/freelancers/${encodeURIComponent(id)}`);
  },
  async publicBySlug(slug: string): Promise<PublicFreelancer> {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "https://veci-api-pm1e.onrender.com/api/v1";
    const response = await fetch(`${apiUrl}/public/content/${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Unable to load Freelancer profile (${response.status}).`);
    const envelope = await response.json() as { success: boolean; data?: { entity?: unknown } };
    if (!envelope.success || !envelope.data?.entity) throw new Error("The public Freelancer response is invalid.");
    return PublicFreelancerResponseSchema.parse({ success: true, data: envelope.data.entity }).data;
  },
};
