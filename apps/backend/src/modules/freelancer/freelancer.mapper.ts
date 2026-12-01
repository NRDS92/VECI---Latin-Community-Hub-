import { OwnerFreelancerSchema, PublicFreelancerSchema, type OwnerFreelancer, type PublicFreelancer } from "@ndrs92/contracts";
import type { FreelancerDocument, IFreelancer } from "./freelancer.model";

type FreelancerSource = Pick<IFreelancer, "_id" | "ownerId" | "slug" | "displayName" | "headline" | "description" | "category" | "specialties" | "services" | "languages" | "cityId" | "country" | "serviceArea" | "serviceModes" | "images" | "pricing" | "contact" | "moderation" | "status" | "createdAt" | "updatedAt">;

const publicFields = (source: FreelancerSource, slug = source.slug) => ({
  id: String(source._id), slug, displayName: source.displayName, headline: source.headline,
  description: source.description, category: source.category,
  specialties: source.specialties ?? [], services: source.services ?? [], languages: source.languages ?? [],
  cityId: source.cityId, country: source.country, serviceArea: source.serviceArea ?? [], serviceModes: source.serviceModes ?? [],
  images: { profile: source.images.profile, ...(source.images.cover ? { cover: source.images.cover } : {}), gallery: source.images.gallery ?? [] },
  ...(source.pricing ? { pricing: source.pricing } : {}),
  contact: {
    ...(source.contact?.whatsapp ? { whatsapp: source.contact.whatsapp } : {}),
    ...(source.contact?.instagram ? { instagram: source.contact.instagram } : {}),
    ...(source.contact?.email ? { email: source.contact.email } : {}),
    ...(source.contact?.website ? { website: source.contact.website } : {}),
  },
  createdAt: source.createdAt.toISOString(),
});

export const toPublicFreelancer = (source: FreelancerDocument | FreelancerSource, slug?: string): PublicFreelancer =>
  PublicFreelancerSchema.parse(publicFields(source as FreelancerSource, slug));

export const toOwnerFreelancer = (source: FreelancerDocument | FreelancerSource): OwnerFreelancer => {
  const data = source as FreelancerSource;
  return OwnerFreelancerSchema.parse({
    ...publicFields(data), ownerId: String(data.ownerId),
    moderationStatus: data.moderation.status.toLowerCase(),
    ...(data.moderation.rejectionComment ? { moderationReason: data.moderation.rejectionComment } : {}),
    status: data.status, updatedAt: data.updatedAt.toISOString(),
  });
};