import type { EventOrganizerAudienceCounts } from "@ndrs92/contracts";
import { createAudienceReleaseLedger } from "./audience-release-ledger";
import { isAssignedCountryCode } from "./iso-country-code";

const suppressed = { status: "suppressed" } as const;

export const withheldAudienceCounts = (): EventOrganizerAudienceCounts => ({
  viewers: { nationality: suppressed, residenceCity: suppressed },
  attendees: { nationality: suppressed, residenceCity: suppressed },
});

type SyntheticPartition = {
  first: number;
  last: number;
  cohort: keyof EventOrganizerAudienceCounts;
  dimension: "nationality" | "residenceCity";
  // A fixed public list established before inspecting the histogram.
  categories: readonly { key: string; label: string }[];
  // Ordinals belong to one immutable synthetic population across all domains.
  people: readonly { ordinal: number; key: string | null }[];
};

export async function publishScheduledAudienceFixture(
  ledger: ReturnType<typeof createAudienceReleaseLedger>,
  now: Date,
  partition: SyntheticPartition,
): Promise<EventOrganizerAudienceCounts> {
  const result = withheldAudienceCounts();
  const { first, last, cohort, dimension, categories, people } = partition;
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) ||
      first < 0 || last < first || categories.length === 0 || categories.length > 10 ||
      new Set(categories.map(({ key }) => key)).size !== categories.length ||
      categories.some(({ key, label }) => !key.trim() || !label.trim() ||
        (dimension === "nationality" && !isAssignedCountryCode(key)))) return result;

  // A scheduled attempt spends the UTC day even if no counts can be released.
  // Counts and identifiers never enter the ledger.
  if (!await ledger.consumeScheduledFixture(now, first, last)) return result;
  if (people.length < 15 || people.length > 10_000) return result;

  const seen = new Set<number>();
  const histogram = new Map<string | null, number>();
  for (const { ordinal, key } of people) {
    if (!Number.isSafeInteger(ordinal) || ordinal < first || ordinal > last || seen.has(ordinal)) return result;
    seen.add(ordinal);
    histogram.set(key, (histogram.get(key) ?? 0) + 1);
  }
  const groups = categories.map(({ key, label }) => ({ key, label, count: histogram.get(key) ?? 0 }));
  if (groups.some(({ count }) => count < 5) ||
      people.length - groups.reduce((sum, { count }) => sum + count, 0) < 10) return result;

  result[cohort][dimension] = { status: "available", groups };
  return result;
}
