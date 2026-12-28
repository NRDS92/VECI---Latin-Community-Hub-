import { isolatedAudienceEnabled, retireIsolatedAudienceReleases } from "../../shared/audience-analytics/audience-release-ledger";
import { User, IUser } from "./user.model";

import { audienceNationalityOptions, isAssignedCountryCode } from "../../shared/audience-analytics/iso-country-code";

import { audiencePolicyVersion } from "../../shared/audience-analytics/audience-eligibility";
export const audienceConsentAvailable = isolatedAudienceEnabled;

export const sanitizeUser = (user: IUser) => ({
  _id: user._id,
  name: user.name,
  email: user.email,

  role: user.role,
  provider: user.provider,

  subscription: {
    plan: user.subscription.plan,
    maxBusinesses: user.subscription.maxBusinesses,
  },

  cityId: user.cityId,
  originCountry: user.originCountry,

  profileImage: user.profileImage,
  bio: user.bio,

  favorites: user.favorites,

  onboardingCompleted: user.onboardingCompleted,
  isVerified: user.isVerified,

  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// --------------------------------------------------
// Toggle Favorite
// --------------------------------------------------

export const toggleFavorite = async (
  userId: string,
  eventId: string
) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }

  const isFavorite = user.favorites.some(
    (id) => id.toString() === eventId
  );

  if (isFavorite) {
    user.favorites = user.favorites.filter(
      (id) => id.toString() !== eventId
    );
  } else {
    user.favorites.push(eventId as any);
  }

  await user.save();

  return user.favorites;
};

// --------------------------------------------------
// Update User
// --------------------------------------------------

export const updateUser = async (
    userId: string,
    data: {
        name?: string;
        nationalityCountryCode?: string | null;
        audienceAnalyticsConsent?: { decision: "accept" | "withdraw"; version: string };
        cityId?: string;
        originCountry?: string;
        bio?: string;
        onboardingCompleted?: boolean;
    }
) => {
    if (Object.hasOwn(data, "nationalityCountryCode")) {
        const input = data.nationalityCountryCode;
        const code = typeof input === "string" ? input.trim().toUpperCase() : null;
        if (
            !audienceConsentAvailable() || Object.keys(data).length !== 1 ||
            (input !== null && (code === null || !isAssignedCountryCode(code)))
        ) throw new Error("Unsupported nationality country code");

        await retireIsolatedAudienceReleases();
        const user = await User.findOneAndUpdate(
            { _id: userId, accountStatus: "active" },
            code === null ? { $unset: { nationalityCountryCode: 1 } } : { $set: { nationalityCountryCode: code } },
            { returnDocument: "after" },
        ).select("+nationalityCountryCode");
        if (!user) throw new Error("User not found");
        return { ...sanitizeUser(user), nationalityCountryCode: user.nationalityCountryCode ?? null };
    }
    if (Object.hasOwn(data, "audienceAnalyticsConsent")) {
        const input = data.audienceAnalyticsConsent;
        if (
            !audienceConsentAvailable() || Object.keys(data).length !== 1 ||
            !input || input.version !== audiencePolicyVersion ||
            (input.decision !== "accept" && input.decision !== "withdraw") ||
            Object.keys(input).some((key) => key !== "decision" && key !== "version")
        ) throw new Error("Unsupported audience analytics consent");

        if (input.decision === "withdraw") await retireIsolatedAudienceReleases();
        const account = { _id: userId, accountStatus: "active" };
        const now = new Date();
        if (input.decision === "accept") {
            await User.updateOne({
                ...account,
                $nor: [{ "audienceAnalyticsConsent.status": "accepted", "audienceAnalyticsConsent.version": input.version }],
            }, {
                $set: { audienceAnalyticsConsent: { status: "accepted", version: input.version, grantedAt: now } },
            });
        } else {
            await User.updateOne({
                ...account, "audienceAnalyticsConsent.status": "accepted",
            }, {
                $set: { "audienceAnalyticsConsent.status": "withdrawn", "audienceAnalyticsConsent.withdrawnAt": now },
            });
        }
        const user = await User.findOne(account).select("+audienceAnalyticsConsent");
        if (!user) throw new Error("User not found");
        return { ...sanitizeUser(user), audienceAnalyticsConsent: user.audienceAnalyticsConsent ?? null };
    }
    const user = await User.findById(userId);
    if (!user) {
        throw new Error("User not found");
    }
    if (data.name !== undefined) {
        const name = data.name.trim();
        if (!name || name.length > 100) {
            throw new Error("Name must be between 1 and 100 characters");
        }
        user.name = name;
    }
    if (data.cityId !== undefined) {
        const cityId = data.cityId.trim();
        if (!cityId) {
            throw new Error("City is required");
        }
        if (user.cityId !== cityId) await retireIsolatedAudienceReleases();
        user.cityId = cityId;
    }
    if (data.originCountry !== undefined) {
        const country = data.originCountry.trim();
        if (country && !/^[a-zA-Z]{2}$/.test(country)) {
            throw new Error("Origin country must be a two-letter country code");
        }
        user.originCountry = country.toUpperCase();
    }
    if (data.bio !== undefined) {
        const bio = data.bio.trim();
        if (bio.length > 500) {
            throw new Error("Bio cannot exceed 500 characters");
        }
        user.bio = bio;
    }
    if (data.onboardingCompleted !== undefined) {
        if (typeof data.onboardingCompleted !== "boolean") {
            throw new Error("Invalid onboardingCompleted value");
        }
        user.onboardingCompleted = data.onboardingCompleted;
    }
    await user.save();
    return sanitizeUser(user);
};

// --------------------------------------------------
// Get Current User
// --------------------------------------------------

export const getMe = async (userId: string) => {
  const query = User.findById(userId);
  if (audienceConsentAvailable()) query.select("+audienceAnalyticsConsent +nationalityCountryCode");
  const user = await query;

  if (!user) {
    throw new Error("User not found");
  }

  return {
    ...sanitizeUser(user),
    ...(audienceConsentAvailable() && {
      audienceAnalyticsConsent: user.audienceAnalyticsConsent ?? null,
      nationalityCountryCode: user.nationalityCountryCode ?? null,
      audienceAnalyticsPolicy: { version: audiencePolicyVersion, nationalityOptions: audienceNationalityOptions() },
    }),
  };
};

// --------------------------------------------------
// Get Favorites
// --------------------------------------------------

export const getFavorites = async (userId: string) => {
  const user = await User.findById(userId).populate({
    path: "favorites",
    populate: [
      {
        path: "createdBy",
        select: "name profileImage",
      },
      {
        path: "businessId",
        select: "name category images",
      },
    ],
  });

  if (!user) {
    throw new Error("User not found");
  }

  return user.favorites;
};