import {
  buildCommunityDiscoverMetadata,
  DISCOVER_CITY_INDEX,
  DISCOVER_METADATA_VERSION,
  DISCOVER_PREFIX_INDEX,
  type CommunityDiscoverMetadata,
} from "./community-discover.metadata";
import { COMMUNITY_INTERACTION_NOTIFICATION_TYPES } from "@ndrs92/contracts";
import mongoose, { Schema, model, type Document, type HydratedDocument } from "mongoose";
import { CommunityGeographicScopeSchema, type CommunityGeographicScope } from "@ndrs92/contracts";
import { ModerationSchema } from "../../shared/moderation/moderation.schema";
import type { ModerationRejectionReason, ModerationStatus } from "../../shared/constants/moderation";

import type { VerifiedCommunityAnchor } from './community-geoapify.references';

export interface ICommunity extends Document {
  name: string;
  slug: string;
  description?: string;
  interests: string[];
  cityId: string;
  country: string;
  verifiedAnchor?: VerifiedCommunityAnchor;
  discoverMetadata?: CommunityDiscoverMetadata;
  categoryId?: string;
  geographicScope?: CommunityGeographicScope;
  images: { profile?: string; cover?: string; gallery: string[] };
  contact: { website?: string; instagram?: string; whatsapp?: string; email?: string };
  owner: mongoose.Types.ObjectId | null;
  lifecycleState?: "owned" | "ownerless" | "closed";
  suspensionId?: mongoose.Types.ObjectId;
  statusBeforeOwnerless?: ICommunity["status"];
  publishedBeforeOwnerless?: boolean;
  ownershipRevision?: number;
  membershipPolicy: "open" | "approval";
  memberCount: number;
  moderation: { status: ModerationStatus; reviewedBy?: mongoose.Types.ObjectId; reviewedAt?: Date; rejectionReason?: ModerationRejectionReason; rejectionComment?: string };
  status: "active" | "suspended" | "blocked";
  createdAt: Date;
  updatedAt: Date;
}

const communitySchema = new Schema<ICommunity>({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, maxlength: 5000 },
  interests: { type: [String], default: [] },
  cityId: { type: String, required: true, trim: true },
  country: { type: String, required: true, trim: true },
  verifiedAnchor: {
    type: new Schema<VerifiedCommunityAnchor>({
      cityKey: { type: String, required: true },
      placeId: { type: String, required: true },
      locality: { type: String, required: true },
      countryCode: { type: String, required: true },
      resultType: { type: String, enum: ["city"], required: true },
      subdivisionCode: String,
      latitude: Number,
      longitude: Number,
    }, { _id: false }),
  },
  discoverMetadata: {
    type: new Schema<CommunityDiscoverMetadata>({
      version: { type: Number, required: true },
      name: String,
      cityKey: String,
      scopeKind: String,
    }, { _id: false }),
  },
  categoryId: String,
  geographicScope: {
    type: Schema.Types.Mixed,
    validate: (scope: unknown) => CommunityGeographicScopeSchema.safeParse(scope).success,
  },
  images: {
    profile: String,
    cover: String,
    gallery: { type: [String], default: [] },
  },
  contact: { website: String, instagram: String, whatsapp: String, email: String },
  owner: { type: Schema.Types.ObjectId, ref: "User", index: true,
    required(this: ICommunity) { return !this.lifecycleState || this.lifecycleState === "owned"; } },
  lifecycleState: { type: String, enum: ["owned", "ownerless", "closed"], default: "owned" },
  suspensionId: Schema.Types.ObjectId,
  statusBeforeOwnerless: { type: String, enum: ["active", "suspended", "blocked"] },
  publishedBeforeOwnerless: Boolean,
  ownershipRevision: { type: Number, default: 0 },
  membershipPolicy: { type: String, enum: ["open", "approval"], required: true },
  memberCount: { type: Number, min: 0, default: 1, required: true },
  moderation: { type: ModerationSchema, default: () => ({}) },
  status: { type: String, enum: ["active", "suspended", "blocked"], default: "active", required: true },
}, { timestamps: true, strict: "throw" });

communitySchema.pre("validate", function () {
  if (this.lifecycleState === "ownerless" && (this.owner !== null || this.status !== "suspended" || !this.suspensionId)) {
    this.invalidate("lifecycleState", "Ownerless Communities must be suspended and carry a suspension transition");
  }
  if (this.lifecycleState === "closed" && this.status === "active") {
    this.invalidate("lifecycleState", "Closed Communities cannot be active");
  }
});

communitySchema.pre("save", function () {
  if (this.isNew || this.discoverMetadata?.version !== DISCOVER_METADATA_VERSION
    || this.isModified(["name", "cityId", "country", "geographicScope"])) {
    this.discoverMetadata = buildCommunityDiscoverMetadata(this);
  }
});

communitySchema.index({ status: 1, "moderation.status": 1, createdAt: -1 });
communitySchema.index(
  { "discoverMetadata.version": 1, status: 1, "moderation.status": 1, "discoverMetadata.name": 1 },
  { name: DISCOVER_PREFIX_INDEX, collation: { locale: "simple" } },
);
communitySchema.index(
  { "discoverMetadata.version": 1, status: 1, "moderation.status": 1, "discoverMetadata.cityKey": 1, _id: -1 },
  { name: DISCOVER_CITY_INDEX, collation: { locale: "simple" } },
);
communitySchema.index({ status: 1, "moderation.status": 1, _id: -1 });
communitySchema.index({ status: 1, "moderation.status": 1, categoryId: 1, _id: -1 });
communitySchema.index({ cityId: 1, status: 1, "moderation.status": 1 });
communitySchema.index({ interests: 1, status: 1, "moderation.status": 1 });

export const Community = (mongoose.models.Community as mongoose.Model<ICommunity> | undefined)
  ?? model<ICommunity>("Community", communitySchema);

export interface ICommunityMembership extends Document {
  communityId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  role: "owner" | "admin" | "member";
  status: "pending" | "active" | "rejected" | "banned";
  joinedAt?: Date;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const membershipSchema = new Schema<ICommunityMembership>({
  communityId: { type: Schema.Types.ObjectId, ref: "Community", required: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  role: { type: String, enum: ["owner", "admin", "member"], default: "member", required: true },
  status: { type: String, enum: ["pending", "active", "rejected", "banned"], required: true },
  joinedAt: Date,
  reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
  reviewedAt: Date,
}, { timestamps: true, strict: "throw" });
membershipSchema.index({ communityId: 1, userId: 1 }, { unique: true });
membershipSchema.index({ communityId: 1, status: 1, createdAt: 1 });
membershipSchema.index({ userId: 1, status: 1, updatedAt: -1 });

export const CommunityMembership = (mongoose.models.CommunityMembership as mongoose.Model<ICommunityMembership> | undefined)
  ?? model<ICommunityMembership>("CommunityMembership", membershipSchema);

export interface ICommunityPost extends Document {
  communityId: mongoose.Types.ObjectId;
  authorId?: mongoose.Types.ObjectId;
  type: "post" | "announcement";
  text: string;
  images: string[];
  pinnedAt?: Date;
  pollOptions?: string[];
  pollClosesAt?: Date;
  pollClosedAt?: Date;
  pollClosedBy?: mongoose.Types.ObjectId;
  notifyPollCreated?: boolean;
  status: "active" | "hidden" | "removed";
  createdAt: Date;
  updatedAt: Date;
}
const postSchema = new Schema<ICommunityPost>({
  communityId: { type: Schema.Types.ObjectId, ref: "Community", required: true },
  authorId: { type: Schema.Types.ObjectId, ref: "User", required(this: ICommunityPost) { return this.status !== "removed"; } },
  type: { type: String, enum: ["post", "announcement"], required: true },
  text: { type: String, required: true, maxlength: 10000 },
  images: { type: [String], default: [] },
  pinnedAt: Date,
  pollOptions: { type: [String], default: undefined },
  pollClosesAt: Date,
  pollClosedAt: Date,
  pollClosedBy: Schema.Types.ObjectId,
  notifyPollCreated: Boolean,
  status: { type: String, enum: ["active", "hidden", "removed"], default: "active", required: true },
}, { timestamps: true, strict: "throw" });
postSchema.index({ communityId: 1, status: 1, createdAt: -1, _id: -1 });
postSchema.index({ communityId: 1, status: 1, pinnedAt: -1, _id: -1 }, { partialFilterExpression: { pinnedAt: { $exists: true } } });
postSchema.index({ authorId: 1, createdAt: -1 });
export const CommunityPost = (mongoose.models.CommunityPost as mongoose.Model<ICommunityPost> | undefined)
  ?? model<ICommunityPost>("CommunityPost", postSchema);

// The MongoDB primary key enforces one reaction even before secondary indexes are built.
const postLikeSchema = new Schema({
  _id: { type: String, required: true },
  postId: { type: Schema.Types.ObjectId, required: true, index: true },
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
}, { strict: "throw" });
export const CommunityPostLike = model("CommunityPostLike", postLikeSchema);

const postVoteSchema = new Schema({
  // Deterministic primary key enforces one ballot per member and poll.
  _id: { type: String, required: true },
  postId: { type: Schema.Types.ObjectId, required: true, index: true },
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  option: { type: Number, required: true },
}, { strict: "throw" });
export const CommunityPollVote = model("CommunityPollVote", postVoteSchema);

export interface ICommunityComment extends Document {
  communityId: mongoose.Types.ObjectId;
  postId: mongoose.Types.ObjectId;
  authorId: mongoose.Types.ObjectId;
  text: string;
  status: "active" | "hidden" | "removed";
  createdAt: Date;
  updatedAt: Date;
}
const commentSchema = new Schema<ICommunityComment>({
  communityId: { type: Schema.Types.ObjectId, ref: "Community", required: true },
  postId: { type: Schema.Types.ObjectId, ref: "CommunityPost", required: true },
  authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true, maxlength: 5000 },
  status: { type: String, enum: ["active", "hidden", "removed"], default: "active", required: true },
}, { timestamps: true, strict: "throw" });
commentSchema.index({ communityId: 1, postId: 1, status: 1, createdAt: 1 });
export const CommunityComment = (mongoose.models.CommunityComment as mongoose.Model<ICommunityComment> | undefined)
  ?? model<ICommunityComment>("CommunityComment", commentSchema);

export const LEGACY_COMMUNITY_NOTIFICATION_TYPES = ["membership_approved", "membership_rejected", "event_published", "announcement"] as const;

export interface ICommunityNotification extends Document {
  userId: mongoose.Types.ObjectId;
  communityId: mongoose.Types.ObjectId;
  type: typeof LEGACY_COMMUNITY_NOTIFICATION_TYPES[number] | "community_suspended" | typeof COMMUNITY_INTERACTION_NOTIFICATION_TYPES[number];
  postId?: mongoose.Types.ObjectId;
  commentId?: mongoose.Types.ObjectId;
  eventId?: mongoose.Types.ObjectId;
  eventKey: string;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
const notificationSchema = new Schema<ICommunityNotification>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  communityId: { type: Schema.Types.ObjectId, ref: "Community", required: true },
  type: { type: String, enum: [...LEGACY_COMMUNITY_NOTIFICATION_TYPES, "community_suspended", ...COMMUNITY_INTERACTION_NOTIFICATION_TYPES], required: true },
  eventId: { type: Schema.Types.ObjectId, ref: "Event",
    required(this: ICommunityNotification) { return this.type === "community_suspended"; } },
  postId: Schema.Types.ObjectId,
  commentId: Schema.Types.ObjectId,
  eventKey: { type: String, required: true },
  readAt: Date,
}, { timestamps: true, strict: "throw" });
notificationSchema.index({ userId: 1, eventKey: 1 }, { unique: true });
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, type: 1, createdAt: -1, _id: -1 });
export const CommunityNotification = (mongoose.models.CommunityNotification as mongoose.Model<ICommunityNotification> | undefined)
  ?? model<ICommunityNotification>("CommunityNotification", notificationSchema);

export interface ICommunityContentReport extends Document {
  communityId: mongoose.Types.ObjectId;
  reporterId: mongoose.Types.ObjectId;
  targetType: "post" | "comment";
  targetId: mongoose.Types.ObjectId;
  reason: "spam" | "harassment" | "hate" | "sexual_content" | "violence" | "other";
  status: "pending" | "resolved" | "dismissed";
  resolvedBy?: mongoose.Types.ObjectId;
  resolutionNote?: string;
  createdAt: Date;
  updatedAt: Date;
}
const contentReportSchema = new Schema<ICommunityContentReport>({
  communityId: { type: Schema.Types.ObjectId, ref: "Community", required: true },
  reporterId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  targetType: { type: String, enum: ["post", "comment"], required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  reason: { type: String, enum: ["spam", "harassment", "hate", "sexual_content", "violence", "other"], required: true },
  status: { type: String, enum: ["pending", "resolved", "dismissed"], default: "pending", required: true },
  resolvedBy: { type: Schema.Types.ObjectId, ref: "User" },
  resolutionNote: { type: String, maxlength: 1000 },
}, { timestamps: true, strict: "throw" });
contentReportSchema.index({ reporterId: 1, targetType: 1, targetId: 1 }, { unique: true });
contentReportSchema.index({ status: 1, createdAt: 1 });
export const CommunityContentReport = (mongoose.models.CommunityContentReport as mongoose.Model<ICommunityContentReport> | undefined)
  ?? model<ICommunityContentReport>("CommunityContentReport", contentReportSchema);
