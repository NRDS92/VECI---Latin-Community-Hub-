import axios from "axios";
import {
  CreateFreelancerRequestSchema,
  OwnerFreelancerResponseSchema,
  OwnerFreelancersResponseSchema,
  PublicFreelancerSchema,
  UpdateFreelancerRequestSchema,
  type CreateFreelancerRequest,
  type OwnerFreelancer,
  type PublicFreelancer,
  type UpdateFreelancerRequest,
} from "@ndrs92/contracts";
import { api } from "../../../api/clients";
import { API_V1_URL } from "../../../config/env";

export async function createFreelancer(input: CreateFreelancerRequest): Promise<OwnerFreelancer> {
  const response = await api.post("/freelancers", CreateFreelancerRequestSchema.parse(input));
  return OwnerFreelancerResponseSchema.parse(response.data).data;
}

export async function updateFreelancer(id: string, input: UpdateFreelancerRequest): Promise<OwnerFreelancer> {
  const response = await api.patch(`/freelancers/${encodeURIComponent(id)}`, UpdateFreelancerRequestSchema.parse(input));
  return OwnerFreelancerResponseSchema.parse(response.data).data;
}

export async function getMyFreelancers(): Promise<OwnerFreelancer[]> {
  const response = await api.get("/freelancers/me");
  return OwnerFreelancersResponseSchema.parse(response.data).data;
}

export async function getFreelancerById(id: string): Promise<OwnerFreelancer> {
  const response = await api.get(`/freelancers/${encodeURIComponent(id)}`);
  return OwnerFreelancerResponseSchema.parse(response.data).data;
}

export async function deleteFreelancer(id: string): Promise<void> {
  await api.delete(`/freelancers/${encodeURIComponent(id)}`);
}

export async function getPublicFreelancerBySlug(slug: string): Promise<PublicFreelancer> {
  const response = await axios.get(`${API_V1_URL}/public/content/${encodeURIComponent(slug)}`, { timeout: 15000 });
  if (response.data?.success !== true || response.data?.data?.publication?.entityType !== "FREELANCER") throw new Error("Expected a public Freelancer publication");
  return PublicFreelancerSchema.parse(response.data.data.entity);
}
