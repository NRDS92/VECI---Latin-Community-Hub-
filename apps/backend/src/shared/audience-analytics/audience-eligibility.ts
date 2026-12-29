export const audiencePolicyVersion = "ana-001-review";

export type AudienceGrant = {
  status: "accepted" | "withdrawn";
  version: string;
  grantedAt: Date;
  withdrawnAt?: Date | null;
};

type EligibilityInput = {
  requiredVersion: string;
  now: Date;
  occurredAt: Date;
  grant?: AudienceGrant | null;
  deletedAt?: Date | null;
};

export function audienceRetentionFloor(now: Date): Date {
  const cutoff = new Date(now);
  const day = cutoff.getUTCDate();
  cutoff.setUTCDate(1);
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
  const monthEnd = new Date(cutoff);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1, 0);
  cutoff.setUTCDate(Math.min(day, monthEnd.getUTCDate()));
  return cutoff;
}

export function isAudienceInteractionEligible({
  requiredVersion, now, occurredAt, grant, deletedAt,
}: EligibilityInput): boolean {
  if (
    !grant || !requiredVersion || grant.status !== "accepted" || grant.version !== requiredVersion ||
    grant.withdrawnAt != null || deletedAt != null
  ) {
    return false;
  }

  return occurredAt >= audienceRetentionFloor(now) &&
    occurredAt >= grant.grantedAt &&
    occurredAt <= now;
}
