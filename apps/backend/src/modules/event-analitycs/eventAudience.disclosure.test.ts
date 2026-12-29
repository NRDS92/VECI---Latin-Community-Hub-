import { EventOrganizerAudienceSchema } from "@ndrs92/contracts";
import { createSingleSnapshotReview, withheldEventAudience } from "./eventAudience.disclosure";
import type { InternalAudienceCounts } from "../../shared/audience-analytics/audience-count-stages";

const scope = { eventId: "fixture-event", nationality: [{ key: "DE", label: "Germany" }, { key: "ES", label: "Spain" }] };
const counts = (hidden: InternalAudienceCounts["nationalities"], total = 31): InternalAudienceCounts => ({
  eligible: [{ count: total }],
  nationalities: [{ _id: "DE", count: 10 }, { _id: "ES", count: 9 }, ...hidden],
  residenceCities: [{ _id: "undisclosed-city", count: total }],
});

it("releases a useful fixed subset without allowing a hidden bin to be reconstructed", () => {
  const published = new Set<string>();
  for (let hiddenCount = 0; hiddenCount <= 12; hiddenCount += 1) {
    const review = createSingleSnapshotReview(scope);
    review.evaluate(counts([{ _id: "FR", count: hiddenCount }, { _id: "PT", count: 12 - hiddenCount }]));
    const result = review.read(scope.eventId);
    expect(EventOrganizerAudienceSchema.safeParse(result.viewers).success).toBe(true);
    expect(result.viewers.nationality).toMatchObject({
      status: "available", coverage: "undisclosed",
      groups: [{ key: "DE", count: 10, fraction: 10 / 31 }, { key: "ES", count: 9, fraction: 9 / 31 }],
    });
    published.add(JSON.stringify(result));
  }
  expect(published.size).toBe(1);
});

it("suppresses the entire distribution when the fixed list or its complement is too small", () => {
  const review = createSingleSnapshotReview(scope);
  review.evaluate(counts([{ _id: "FR", count: 1 }], 20));
  expect(review.read(scope.eventId)).toEqual(withheldEventAudience());
  review.evaluate(counts([{ _id: "FR", count: 12 }]));
  expect(review.read(scope.eventId)).toEqual(withheldEventAudience());

  const invalid = createSingleSnapshotReview(scope);
  invalid.evaluate({
    ...counts([{ _id: "FR", count: 12 }]),
    nationalities: [{ _id: "DE", count: 4 }, { _id: "ES", count: 9 }, { _id: "FR", count: 18 }],
  });
  expect(invalid.read(scope.eventId)).toEqual(withheldEventAudience());
});

it("does not recompute or allow a second cohort, event, or release after invalidation", () => {
  const review = createSingleSnapshotReview(scope);
  review.evaluate(counts([{ _id: "FR", count: 12 }]));
  const first = review.read(scope.eventId);
  review.evaluate(counts([{ _id: "PT", count: 15 }], 34));
  expect(review.read(scope.eventId)).toEqual(first);
  expect(first.attendees).toEqual(withheldEventAudience().attendees);
  expect(review.read("other-event")).toEqual(withheldEventAudience());
  review.retire();
  review.evaluate(counts([{ _id: "PT", count: 12 }]));
  expect(review.read(scope.eventId)).toEqual(withheldEventAudience());
});

it("expires the review snapshot without creating another publication window", () => {
  let now = 0;
  const review = createSingleSnapshotReview(scope, () => now);
  review.evaluate(counts([{ _id: "FR", count: 12 }]));
  expect(review.read(scope.eventId).viewers.nationality.status).toBe("available");
  now = 5 * 60_000;
  expect(review.read(scope.eventId)).toEqual(withheldEventAudience());
  review.evaluate(counts([{ _id: "PT", count: 12 }]));
  expect(review.read(scope.eventId)).toEqual(withheldEventAudience());
});
