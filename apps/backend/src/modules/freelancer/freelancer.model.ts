import mongoose, { Schema, type Document, type HydratedDocument } from "mongoose";
import { ModerationSchema } from "../../shared/moderation/moderation.schema";
import type { ModerationRejectionReason, ModerationStatus } from "../../shared/constants/moderation";
import type { FreelancerCategory, FreelancerContact, FreelancerPricing, FreelancerServiceMode } from "@ndrs92/contracts";

export interface IFreelancer extends Document {
  ownerId: mongoose.Types.ObjectId;
  slug: string;
  displayName: string;
  headline: string;
  description: string;
  category: FreelancerCategory;
  specialties: string[];
  services: string[];
  languages: string[];
  cityId: string;
  country: string;
  serviceArea: string[];
  serviceModes: FreelancerServiceMode[];
  images: { profile: string; cover?: string; gallery: string[] };
  pricing?: FreelancerPricing;
  contact: FreelancerContact;
  moderation: { status: ModerationStatus; reviewedBy?: mongoose.Types.ObjectId; reviewedAt?: Date; rejectionReason?: ModerationRejectionReason; rejectionComment?: string };
  status: "active" | "blocked";
  createdAt: Date;
  updatedAt: Date;
}

const freelancerSchema = new Schema<IFreelancer>({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  displayName: { type: String, required: true, trim: true, maxlength: 120 },
  headline: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  category: { type: String, required: true, index: true },
  specialties: { type: [String], default: [] },
  services: { type: [String], required: true },
  languages: { type: [String], default: [] },
  cityId: { type: String, required: true, trim: true, index: true },
  country: { type: String, required: true, trim: true },
  serviceArea: { type: [String], default: [] },
  serviceModes: { type: [String], required: true },
  images: {
    profile: { type: String, required: true },
    cover: String,
    gallery: { type: [String], default: [] },
  },
  pricing: { type: Schema.Types.Mixed },
  contact: { whatsapp: String, instagram: String, email: String, website: String },
  moderation: { type: ModerationSchema, default: () => ({}) },
  status: { type: String, enum: ["active", "blocked"], default: "active", required: true, index: true },
}, { timestamps: true, strict: "throw" });

freelancerSchema.index({ cityId: 1, category: 1, status: 1, "moderation.status": 1 });
freelancerSchema.index({ displayName: "text", headline: "text", specialties: "text", services: "text" });

export const Freelancer = (mongoose.models.Freelancer as mongoose.Model<IFreelancer> | undefined)
  ?? mongoose.model<IFreelancer>("Freelancer", freelancerSchema);
export type FreelancerDocument = HydratedDocument<IFreelancer>;