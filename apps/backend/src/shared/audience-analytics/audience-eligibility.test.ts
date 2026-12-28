import { isAudienceInteractionEligible, type AudienceGrant } from "./audience-eligibility";

const now = new Date("2028-02-29T12:00:00Z");
const beforeCutoff = new Date("2027-02-28T11:59:59Z");
const cutoff = new Date("2027-02-28T12:00:00Z");
const grant: AudienceGrant = { status: "accepted", version: "fixture-v1", grantedAt: beforeCutoff };
const input = { now, requiredVersion: grant.version, occurredAt: cutoff, grant };

it.each(["Event viewer", "Event attendee", "Business follower", "Community member"])(
  "applies the same unified grant to an eligible %s interaction",
  () => {
    expect(isAudienceInteractionEligible(input)).toBe(true);
    expect(isAudienceInteractionEligible({ ...input, occurredAt: beforeCutoff })).toBe(false);
    expect(isAudienceInteractionEligible({ ...input, occurredAt: new Date("2028-03-01") })).toBe(false);
  },
);

it("requires a current explicit grant and rejects withdrawn or deleted profiles", () => {
  expect(isAudienceInteractionEligible({ ...input, grant: null })).toBe(false);
  expect(isAudienceInteractionEligible({ ...input, grant: { ...grant, version: "legacy" } })).toBe(false);
  expect(isAudienceInteractionEligible({ ...input, grant: { ...grant, status: "withdrawn" } })).toBe(false);
  expect(isAudienceInteractionEligible({ ...input, grant: { ...grant, withdrawnAt: now } })).toBe(false);
  expect(isAudienceInteractionEligible({ ...input, deletedAt: now })).toBe(false);
});

it("uses the current acceptance timestamp after reacceptance", () => {
  expect(isAudienceInteractionEligible({ ...input, grant: { ...grant, grantedAt: now } })).toBe(false);
  expect(isAudienceInteractionEligible({ ...input, occurredAt: now, grant: { ...grant, grantedAt: now } })).toBe(true);
});
