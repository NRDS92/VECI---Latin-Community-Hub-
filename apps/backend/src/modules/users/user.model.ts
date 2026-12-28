import mongoose, { Schema, Document } from "mongoose";

import type { AudienceGrant } from "../../shared/audience-analytics/audience-eligibility";

export const AUTH_PROVIDERS = {
  EMAIL: "email",
  GOOGLE: "google",
} as const;

export type AuthProvider =
  (typeof AUTH_PROVIDERS)[keyof typeof AUTH_PROVIDERS];

// -------------------------
// Subscription Plans
// -------------------------

export const SUBSCRIPTION_PLANS = {
  FREE: "FREE",
  BUSINESS: "BUSINESS",
  BUSINESS_PRO: "BUSINESS_PRO",
  ENTERPRISE: "ENTERPRISE",
} as const;

export type SubscriptionPlan =
  (typeof SUBSCRIPTION_PLANS)[keyof typeof SUBSCRIPTION_PLANS];

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash?: string;
  tokenVersion: number;
  resourceQuotaLockVersion: number;
  provider: AuthProvider;
  providerId?: string;
  role: "user" | "admin";
  accountStatus: "active" | "pending_deletion";
  subscription: {
    plan: SubscriptionPlan;
    maxBusinesses: number;
  };
  cityId?: string;
  audienceAnalyticsConsent?: AudienceGrant;
  originCountry?: string;
  nationalityCountryCode?: string;
  profileImage?: string;
  profileImagePublicId?: string;
  bio?: string;
  favorites: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
  isVerified: boolean;
  verificationToken?: string;
  onboardingCompleted: boolean;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    profileImagePublicId: {
        type: String,
        required: false,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    provider: {
      type: String,
      enum: Object.values(AUTH_PROVIDERS),
      default: AUTH_PROVIDERS.EMAIL,
    },

    providerId: {
      type: String,
      default: null,
    },

    passwordHash: {
      type: String,
      required: function (this: IUser) {
        return this.provider === AUTH_PROVIDERS.EMAIL;
      },
    },
    tokenVersion: { type: Number, default: 0, min: 0 },
    // Updated inside resource-create transactions to serialize quota checks per user.
    resourceQuotaLockVersion: { type: Number, default: 0, min: 0, select: false },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    accountStatus: {
      type: String,
      enum: ["active", "pending_deletion"],
      default: "active",
      required: true,
      index: true,
    },
    subscription: {
      plan: {
        type: String,
        enum: Object.values(SUBSCRIPTION_PLANS),
        default: SUBSCRIPTION_PLANS.FREE,
      },

      maxBusinesses: {
        type: Number,
        default: 1,
        min: 1,
      },
    },

    audienceAnalyticsConsent: {
      type: new Schema<AudienceGrant>({
        status: { type: String, enum: ["accepted", "withdrawn"], required: true },
        version: { type: String, required: true },
        grantedAt: { type: Date, required: true },
        withdrawnAt: { type: Date },
      }, { _id: false }),
      select: false,
      default: undefined,
    },
    cityId: {
      type: String,
      default: null,
    },

    nationalityCountryCode: { type: String, select: false, default: undefined },
    originCountry: {
      type: String,
      uppercase: true,
      trim: true,
      default: null,
    },

    profileImage: {
      type: String,
      default: null,
    },

    bio: {
      type: String,
      maxlength: 500,
      default: null,
    },

    favorites: [
      {
        type: Schema.Types.ObjectId,
        ref: "Event",
      },
    ],

    isVerified: {
      type: Boolean,
      default: false,
    },

    verificationToken: {
      type: String,
      default: null,
    },

    onboardingCompleted: {
      type: Boolean,
      default: false,
    },

    passwordResetToken: {
      type: String,
      default: null,
      index: true,
    },

    passwordResetExpires: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const User = mongoose.model<IUser>("User", UserSchema);
