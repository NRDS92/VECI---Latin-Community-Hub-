import { describe, expect, it } from "vitest";
import {
  CommunityClosureResponseSchema,
  CommunityLifecycleConflictResponseSchema,
  CommunityLifecycleResponseSchema,
  CommunityNotificationSchema,
  CommunityOwnershipTransferResponseSchema,
  CommunityRecoveryResponseSchema,
  CommunitySuspensionNoticesResponseSchema,
  CreateCommunityClosureRequestSchema,
  CreateCommunityOwnershipTransferRequestSchema,
  CreateCommunityRecoveryRequestSchema,
  DecideCommunityOwnershipTransferRequestSchema,
  DecideCommunityRecoveryConsentRequestSchema,
  OwnerCommunityFoundationSchema,
  OwnerCommunitySchema,
  PublicCommunityFoundationSchema,
  PublicCommunitySchema,
  ReviewCommunityClosureRequestSchema,
  ReviewCommunityRecoveryRequestSchema,
} from "../index.js";

const time = "2026-01-01T00:00:00.000Z";
const communityId = "community-1";
const record = { id: "request-1", communityId, revision: 1, createdAt: time, updatedAt: time };
const successorId = "admin-1";
const ownerId = "owner-1";
const success = <T>(data: T) => ({ success: true, data });

describe("private Community lifecycle commands", () => {
  it.each([CreateCommunityOwnershipTransferRequestSchema, CreateCommunityRecoveryRequestSchema])(
    "accepts a named successor and derives the actor outside the body",
    (schema) => {
      expect(schema.parse({ successorId })).toEqual({ successorId });
      expect(schema.safeParse({ successorId, applicantId: ownerId }).success).toBe(false);
      expect(schema.safeParse({ successorId: "" }).success).toBe(false);
    },
  );

  it.each([DecideCommunityOwnershipTransferRequestSchema, DecideCommunityRecoveryConsentRequestSchema])(
    "requires an explicit successor decision and revision",
    (schema) => {
      for (const decision of ["accept", "decline"]) {
        expect(schema.parse({ decision, expectedRevision: 0 })).toEqual({ decision, expectedRevision: 0 });
      }
      expect(schema.safeParse({ decision: "accept" }).success).toBe(false);
      expect(schema.safeParse({ decision: "accept", expectedRevision: -1 }).success).toBe(false);
      expect(schema.safeParse({ decision: "approve", expectedRevision: 0 }).success).toBe(false);
    },
  );

  it.each([ReviewCommunityClosureRequestSchema, ReviewCommunityRecoveryRequestSchema])(
    "separates platform review from successor consent",
    (schema) => {
      for (const decision of ["approve", "reject"]) {
        expect(schema.parse({ decision, expectedRevision: 1 })).toEqual({ decision, expectedRevision: 1 });
      }
      expect(schema.safeParse({ decision: "accept", expectedRevision: 1 }).success).toBe(false);
      expect(schema.safeParse({ decision: "approve", expectedRevision: 1, reviewerId: ownerId }).success).toBe(false);
    },
  );

  it("uses an empty strict closure body", () => {
    expect(CreateCommunityClosureRequestSchema.parse({})).toEqual({});
    expect(CreateCommunityClosureRequestSchema.safeParse({ ownerId }).success).toBe(false);
  });

  it.each(["pending", "completed", "declined"])("represents a transfer as %s", (status) => {
    const response = success({ ...record, ownerId, successorId, status });
    expect(CommunityOwnershipTransferResponseSchema.parse(response)).toEqual(response);
    expect(CommunityOwnershipTransferResponseSchema.safeParse(
      success({ ...response.data, successorId: ownerId }),
    ).success).toBe(false);
  });

  it.each(["pending", "approved", "rejected"])("represents a closure request as %s", (status) => {
    const response = success({ ...record, ownerId, status });
    expect(CommunityClosureResponseSchema.parse(response)).toEqual(response);
    expect(CommunityClosureResponseSchema.safeParse(success({ ...response.data, status: "cancelled" })).success)
      .toBe(false);
  });

  it("keeps applicant, named successor, consent, review and assignment independent", () => {
    const recovery = {
      ...record, applicantId: "admin-2", successorId,
      consent: "pending", platformReview: "pending", assignment: "pending",
    };
    expect(CommunityRecoveryResponseSchema.parse(success(recovery))).toEqual(success(recovery));
    const completed = { ...recovery, consent: "accepted", platformReview: "approved", assignment: "completed" };
    expect(CommunityRecoveryResponseSchema.parse(success(completed))).toEqual(success(completed));
    for (const prerequisites of [
      { consent: "accepted", platformReview: "pending" },
      { consent: "pending", platformReview: "approved" },
      { consent: "accepted", platformReview: "rejected" },
      { consent: "declined", platformReview: "approved" },
    ]) {
      expect(CommunityRecoveryResponseSchema.safeParse(success({ ...completed, ...prerequisites })).success)
        .toBe(false);
      const pending = { ...recovery, ...prerequisites };
      expect(CommunityRecoveryResponseSchema.parse(success(pending))).toEqual(success(pending));
    }
  });

  it.each(["COMMUNITY_LIFECYCLE_STALE_REVISION", "COMMUNITY_LIFECYCLE_CONFLICT"])(
    "has a stable conflict code %s",
    (code) => {
      const response = { success: false, code, message: "Reload the authorized record." };
      expect(CommunityLifecycleConflictResponseSchema.parse(response)).toEqual(response);
      expect(CommunityLifecycleConflictResponseSchema.safeParse({ ...response, successorId }).success).toBe(false);
    },
  );
});

const states = { communityId, moderationStatus: "rejected", updatedAt: time };
const ownerless = {
  ...states, lifecycleState: "ownerless", status: "suspended",
  ownerId: null, lifecycleReason: "owner_account_deleted",
};
const closed = { ...states, lifecycleState: "closed", ownerId, lifecycleReason: "voluntary_closure_approved" };
const owned = { ...states, lifecycleState: "owned", ownerId, status: "blocked" };

describe("authorized lifecycle representation", () => {
  it.each([ownerless, closed, owned])("represents lifecycle state $lifecycleState", (data) => {
    expect(CommunityLifecycleResponseSchema.parse(success(data))).toEqual(success(data));
  });

  it.each([
    { ...ownerless, ownerId }, { ...ownerless, status: "active" }, { ...ownerless, lifecycleReason: undefined },
    { ...closed, lifecycleReason: "owner_account_deleted" }, { ...owned, ownerId: null },
  ])("rejects contradictory state %j", (data) => {
    expect(CommunityLifecycleResponseSchema.safeParse(success(data)).success).toBe(false);
  });
});

const publicCommunity = {
  id: communityId, slug: "city-readers", name: "City Readers", interests: [],
  cityId: "berlin", country: "Germany", contact: {}, images: { gallery: [] },
  memberCount: 2, createdAt: time,
};
const legacyOwner = {
  ...publicCommunity, ownerId, membershipPolicy: "open",
  moderationStatus: "approved", status: "active", updatedAt: time,
};
const classification = { categoryId: "books", geographicScope: { kind: "national", countryCode: "DE" } };

describe("strict legacy and Foundation compatibility", () => {
  it.each([
    [PublicCommunitySchema, publicCommunity],
    [OwnerCommunitySchema, legacyOwner],
    [PublicCommunityFoundationSchema, { ...publicCommunity, ...classification }],
    [OwnerCommunityFoundationSchema, { ...legacyOwner, ...classification }],
  ] as const)("round-trips the existing projection and rejects private fields", (schema, payload) => {
    expect(schema.parse(payload)).toEqual(payload);
    for (const fields of [
      { lifecycleState: "ownerless" }, { lifecycleReason: "owner_account_deleted" },
      { successorId }, { requestId: record.id },
    ]) {
      expect(schema.safeParse({ ...payload, ...fields }).success).toBe(false);
    }
  });

  it("preserves a required Owner and the legacy status enum", () => {
    for (const schema of [OwnerCommunitySchema, OwnerCommunityFoundationSchema]) {
      expect(schema.safeParse({ ...legacyOwner, ownerId: null }).success).toBe(false);
      expect(schema.safeParse({ ...legacyOwner, status: "closed" }).success).toBe(false);
    }
  });

  const notice = { id: "notice-1", userId: "attendee-1", communityId, eventKey: "event-key", createdAt: time };

  it.each(["membership_approved", "membership_rejected", "event_published", "announcement"])(
    "preserves the legacy notification type %s", (type) => {
      expect(CommunityNotificationSchema.parse({ ...notice, type })).toEqual({ ...notice, type });
    },
  );

  it("allows an opt-in suspension notice with Event and stable key context only", () => {
    const data = { ...notice, type: "community_suspended", eventId: "event-1" };
    expect(CommunitySuspensionNoticesResponseSchema.parse(success([data]))).toEqual(success([data]));
    expect(CommunityNotificationSchema.safeParse({ ...notice, type: data.type }).success).toBe(false);
    for (const fields of [{ eventId: undefined }, { eventKey: "" }, { lifecycleReason: "owner_account_deleted" }]) {
      expect(CommunitySuspensionNoticesResponseSchema.safeParse(success([{ ...data, ...fields }])).success)
        .toBe(false);
    }
  });
});
