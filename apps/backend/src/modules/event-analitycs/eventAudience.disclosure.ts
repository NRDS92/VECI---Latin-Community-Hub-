import mongoose from "mongoose";
import { createAudienceReleaseLedger, isolatedAudienceEnabled } from "../../shared/audience-analytics/audience-release-ledger";
import type { EventOrganizerAudience } from "@ndrs92/contracts";
import type { InternalAudienceCounts } from "../../shared/audience-analytics/audience-count-stages";
import { isAssignedCountryCode } from "../../shared/audience-analytics/iso-country-code";

const floor = 5;
const reviewLifetimeMs = 5 * 60_000;
const suppressed = { status: "suppressed" } as const;

export const withheldEventAudience = () => ({
  viewers: { nationality: suppressed, residenceCity: suppressed },
  attendees: { nationality: suppressed, residenceCity: suppressed },
});

type ReleasePair = EventOrganizerAudience;

type FixedScope = {
  eventId: string;
  // This public list must be chosen without consulting the candidate histogram.
  nationality: readonly { key: string; label: string }[];
};

export function createSingleSnapshotReview(scope: FixedScope, clock = Date.now) {
  const expiresAt = clock() + reviewLifetimeMs;
  const { eventId } = scope;
  const categories = scope.nationality.map((entry) => ({ ...entry }));
  let spent = false;
  let published: ReleasePair | undefined;

  return {
    evaluate(counts: InternalAudienceCounts) {
      // Spend the single slot on the first attempt, even if it is suppressed.
      if (spent) return;
      spent = true;
      if (clock() >= expiresAt) return;
      if (
        categories.length === 0 || categories.length > 10 ||
        new Set(categories.map(({ key }) => key)).size !== categories.length ||
        categories.some(({ key, label }) => !isAssignedCountryCode(key) || !label.trim())
      ) return;

      const total = counts.eligible.length === 1 ? counts.eligible[0].count : 0;
      if (!Number.isSafeInteger(total) || total < floor) return;
      const histogram = new Map(counts.nationalities.map(({ _id, count }) => [_id, count]));
      if (histogram.size !== counts.nationalities.length ||
          counts.nationalities.some(({ count }) => !Number.isSafeInteger(count) || count < 0) ||
          counts.nationalities.reduce((sum, { count }) => sum + count, 0) !== total) return;

      const groups = categories.map(({ key, label }) => ({
        key, label, count: histogram.get(key) ?? 0,
      }));
      if (groups.some(({ count }) => count < floor)) return;
      const withheldTotal = total - groups.reduce((sum, { count }) => sum + count, 0);

      // Assume the organizer already knows the denominator. The remainder is not
      // split, and labels outside the fixed whitelist are never enumerated.
      if (withheldTotal < 2 * floor) return;

      published = {
        viewers: {
          nationality: {
            status: "available", coverage: "undisclosed",
            groups: groups.map((group) => ({ ...group, fraction: group.count / total })),
          },
          residenceCity: suppressed,
        },
        attendees: { nationality: suppressed, residenceCity: suppressed },
      };
    },
    read(requestedEventId: string): ReleasePair {
      return requestedEventId === eventId && clock() < expiresAt && published ? structuredClone(published) : withheldEventAudience();
    },
    retire() {
      spent = true;
      published = undefined;
    },
  };
}

let fixtureSlotUsed = false;
let fixtureReview: ReturnType<typeof createSingleSnapshotReview> | undefined;

export function installIsolatedEventDisclosureFixture(review: ReturnType<typeof createSingleSnapshotReview>) {
  if (!isolatedAudienceEnabled() || fixtureSlotUsed) {
    throw new Error("Isolated audience disclosure fixture unavailable");
  }
  fixtureSlotUsed = true;
  fixtureReview = review;
  return () => {
    review.retire();
    fixtureReview = undefined;
  };
}

export async function readIsolatedEventDisclosure(eventId: string): Promise<ReleasePair> {
  const db = mongoose.connection.db;
  const review = fixtureReview;
  if (!isolatedAudienceEnabled() || !review || !db) return withheldEventAudience();
  const candidate = review.read(eventId);
  if (candidate.viewers.nationality.status !== "available") return withheldEventAudience();

  fixtureReview = undefined;
  const allowed = await createAudienceReleaseLedger(db).consume();
  // Clear the in-process snapshot on every attempted publication, including
  // a denial or an indeterminate database outcome.
  const response = allowed ? review.read(eventId) : withheldEventAudience();
  review.retire();
  return response;
}
