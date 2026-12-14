import { Schema, model, Types, type ClientSession } from "mongoose";
import type { BusinessMenuDraft, BusinessPromotionDraft, PublishedBusinessPromotion } from "@ndrs92/contracts";

export type OfferKind = "menu" | "promotion";
export type OfferState = "draft" | "published" | "paused" | "withdrawn" | "removed";
export type OfferDraft = BusinessMenuDraft | BusinessPromotionDraft;
export type OfferRecord = {
  _id: Types.ObjectId;
  businessId: Types.ObjectId;
  revision: number;
  draft: OfferDraft;
  published?: { content: BusinessMenuDraft | PublishedBusinessPromotion; at: Date; revision: number };
  state: OfferState;
  hidden: boolean;
  removedUntil?: Date;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  requestKey?: string;
  requestDigest?: string;
  createdAt: Date;
  updatedAt: Date;
};

const snapshotSchema = new Schema({
  content: { type: Schema.Types.Mixed, required: true },
  at: { type: Date, required: true },
  revision: { type: Number, required: true },
}, { _id: false });

function offerSchema() {
  const schema = new Schema<OfferRecord>({
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true, immutable: true },
    revision: { type: Number, required: true, min: 1 },
    // The strict shared schemas are the validator for these bounded content snapshots.
    draft: { type: Schema.Types.Mixed, required: true },
    published: snapshotSchema,
    state: { type: String, enum: ["draft", "published", "paused", "withdrawn", "removed"], required: true },
    hidden: { type: Boolean, required: true },
    removedUntil: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    requestKey: String,
    requestDigest: String,
  }, { timestamps: true, versionKey: false });
  schema.index({ removedUntil: 1 }, { expireAfterSeconds: 0 });
  return schema;
}

const menu = offerSchema();
menu.index({ businessId: 1 }, { unique: true });
export const BusinessMenu = model("BusinessMenu", menu);

const promotion = offerSchema();
promotion.index({ businessId: 1, state: 1, _id: 1 });
promotion.index({ businessId: 1, _id: 1 });
promotion.index({ businessId: 1, requestKey: 1 }, { unique: true, partialFilterExpression: { requestKey: { $type: "string" } } });
export const BusinessPromotion = model("BusinessPromotion", promotion);

const moderation = new Schema({
  businessId: { type: Schema.Types.ObjectId, required: true },
  resourceId: { type: Schema.Types.ObjectId, required: true },
  kind: { type: String, enum: ["menu", "promotion"], required: true },
  action: { type: String, enum: ["hide", "restore"], required: true },
  reason: { type: String, required: true, maxlength: 500 },
  actorId: { type: Schema.Types.ObjectId, ref: "User" },
  revision: { type: Number, required: true },
}, { timestamps: true });
moderation.index({ businessId: 1, resourceId: 1, revision: -1 });
export const BusinessOfferModeration = model("BusinessOfferModeration", moderation);

const report = new Schema({
  businessId: { type: Schema.Types.ObjectId, required: true },
  resourceId: { type: Schema.Types.ObjectId, required: true },
  kind: { type: String, enum: ["menu", "promotion"], required: true },
  reporterId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
  reason: { type: String, required: true, maxlength: 500 },
}, { timestamps: true });
report.index({ businessId: 1, resourceId: 1, reporterId: 1 }, { unique: true });
report.index({ businessId: 1, _id: -1 });
export const BusinessOfferReport = model("BusinessOfferReport", report);

export async function removeBusinessOfferAccountReferences(accountId: Types.ObjectId, session: ClientSession) {
  await BusinessOfferReport.deleteMany({ reporterId: accountId }, { session });
  await BusinessOfferModeration.updateMany({ actorId: accountId }, { $unset: { actorId: 1 } }, { session });
  for (const resource of [BusinessMenu, BusinessPromotion]) {
    await resource.updateMany({ createdBy: accountId }, { $unset: { createdBy: 1 }, $inc: { revision: 1 } }, { session });
    await resource.updateMany({ updatedBy: accountId }, { $unset: { updatedBy: 1 }, $inc: { revision: 1 } }, { session });
  }
}
