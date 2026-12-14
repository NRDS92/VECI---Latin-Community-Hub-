import { Schema, model } from "mongoose";

/** Registry for staged uploads. No write or delivery endpoint is enabled without an accepted provider. */
const assetSchema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true, immutable: true },
  uploaderId: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  provider: { type: String, enum: ["cloudinary"], required: true, immutable: true },
  providerId: { type: String, required: true, immutable: true, maxlength: 300 },
  resourceType: { type: String, enum: ["image", "raw"], required: true, immutable: true },
  detectedMediaType: { type: String, enum: ["image/jpeg", "image/png", "image/webp", "application/pdf"], required: true },
  bytes: { type: Number, min: 1, max: 10 * 1024 * 1024, required: true },
  validationState: { type: String, enum: ["quarantined", "verified", "rejected"], required: true },
  referenceState: { type: String, enum: ["staged", "referenced", "cleanup_pending"], required: true },
  retainUntil: Date,
}, { timestamps: true });

assetSchema.index({ businessId: 1, _id: 1 });
assetSchema.index({ provider: 1, providerId: 1, resourceType: 1 }, { unique: true });
assetSchema.index({ referenceState: 1, retainUntil: 1 });

export const BusinessMenuAsset = model("BusinessMenuAsset", assetSchema);
