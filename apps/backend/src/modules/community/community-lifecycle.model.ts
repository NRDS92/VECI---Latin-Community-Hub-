import { Schema, model, type Types } from "mongoose";

export interface LifecycleDecision {
  actorId?: Types.ObjectId;
  expectedRevision: number;
  decision: string;
  revision: number;
  status?: string;
  consent?: string;
  platformReview?: string;
  assignment?: string;
  updatedAt: Date;
}

const decisionSchema = new Schema<LifecycleDecision>({
  actorId: Schema.Types.ObjectId,
  expectedRevision: Number,
  decision: String,
  revision: Number,
  status: String,
  consent: String,
  platformReview: String,
  assignment: String,
  updatedAt: Date,
}, { _id: false });

const requestSchema = new Schema({
  communityId: { type: Schema.Types.ObjectId, required: true },
  kind: { type: String, enum: ["transfer", "recovery", "closure"], required: true },
  ownerId: Schema.Types.ObjectId,
  successorId: Schema.Types.ObjectId,
  applicantId: Schema.Types.ObjectId,
  suspensionId: Schema.Types.ObjectId,
  redacted: { type: Boolean, default: false },
  ownershipRevision: { type: Number, default: 0 },
  revision: { type: Number, required: true, default: 0 },
  status: String,
  consent: String,
  platformReview: String,
  assignment: String,
  successorDecision: decisionSchema,
  reviewDecision: decisionSchema,
}, { timestamps: true, strict: "throw" });

requestSchema.index({ communityId: 1, kind: 1 });
requestSchema.index({ ownerId: 1 }, { sparse: true });
requestSchema.index({ successorId: 1 }, { sparse: true });
requestSchema.index({ applicantId: 1 }, { sparse: true });
requestSchema.index({ "successorDecision.actorId": 1 }, { sparse: true });
requestSchema.index({ "reviewDecision.actorId": 1 }, { sparse: true });

export const CommunityLifecycleRequest = model("CommunityLifecycleRequest", requestSchema);
