# VECI-BE-003 — F1.2 Membership and Governance handoff

Branch `codex/veci-be-003`. Reviewed development base `f4eb6ca33736c7a3b1c91edee430fa6d58cd12f7`. All changes are under `apps/backend/**`.

Implementation commit: `bbaeca60533b5782c6fd2ae683948a8ef75aa529`.

## Approved decisions and transitions

| Decision | Prior state or action | Result |
| --- | --- | --- |
| D-007 | Either direction of admission policy change | Existing active, pending, rejected and banned records retain their state. The edit changes only the Community profile. Counts and membership notifications are unaffected. |
| D-007 | New eligible request from absent or rejected state | Open admits an active Member. Approval-required creates a pending Member. Reapplications clear stale decision fields. |
| D-007 | Repeat join from active or pending | Return the existing state and preserve the role for active members. Pending remains pending under either policy. |
| D-007 | Cancel, approve or reject pending | Cancel removes the request. Explicit approval activates membership and issues the existing approval notification. Explicit rejection records a rejection and issues the existing rejection notification. |
| D-008 | Banned User joins or manager attempts generic remove | Join returns `MEMBERSHIP_BANNED`. Generic remove refuses to clear the ban. |
| D-008 | Authorized explicit unban | Banned becomes rejected with role Member and cleared join/review metadata. Count and wall access stay the same. A fresh request follows the current admission policy. |
| D-008 | Ban, remove, or leave active membership | Ban retains the blocking edge. Remove and leave remove the edge. Active-edge changes synchronize the count. Owner membership is protected. Approved suspended Communities retain active non-owner leave. |
| D-009 | Assign or revoke Admin | The active local Owner matching the Community owner pointer can assign Admin to an eligible active Member or revoke an active Admin to Member. Membership and count stay intact. Authorized repeat requests keep the resulting role. |

## Governance permissions

| Operation | Community Owner | Community Admin | Community Member or nonmember | Platform Admin without a local management role |
| --- | --- | --- | --- | --- |
| Review requests | Yes, pending only | Yes, pending only | No | No |
| Remove, ban or explicit unban | Yes, eligible non-owner target | Yes, eligible non-owner and non-Admin target | No | No |
| Assign or revoke Admin | Yes, active target only | No | No | No |
| Change Community profile or admission policy | Existing active manager access | Existing active manager access | No | No |
| Platform Community moderation | Requires separate platform authority | Requires separate platform authority | Requires separate platform authority | Existing platform moderation permissions |

Membership administration requires an approved, operational Community and an active local actor with an eligible account. Managers cannot administer their own edge. Owners cannot leave, be removed, be banned or have their role changed here. The User model represents active and pending-deletion accounts. Community suspension is checked independently. Public reads, active-member wall access, and eligible Event registration by authenticated active nonmembers retain their existing rules.

Admission and management use real transaction writes on the Community so concurrent state, policy and role changes serialize even when the member count stays fixed. Legacy and opt-in profile updates use the same write guard on the actor membership. The Phase 0 User lock coordinates reviewer and promotion eligibility with account deletion. The persistence shape, routes and DTOs stay compatible. No schema, endpoint, lockfile, index or data migration is required.

## Validation

**Ready for Integration review with production restrictions.** Node 26.13.1, isolated MongoMemory replica set, local HTTP and approved fixtures. Complete Backend suite passed 157 tests across 22 suites. Contracts passed 85 tests across 7 files. Backend build, TypeScript check, ESM and CommonJS builds, candidate SHA-256 and distribution match, `git diff --check` and final preflight passed. The Backend suite used the retained strict 0.7.0 parser for legacy payload assertions. The approved 0.8.0 candidate is from Contracts implementation `df6ef245c348804e34a5ace46f9782e9ed8ac5d1` with SHA-256 `AB35762E77C12A92EF55D56CA3095D2A63F326B72C5997B1E5DB4FC5296DB265`.

The isolated HTTP/MongoMemory checks cover both policy flips, repeat pending join, rejected and banned preservation, explicit unban under both policies, wall eligibility, Owner and target authorization, active counts, and notifications. Controlled commit ordering covers policy change versus join, ban/unban versus join, revocation versus approval, competing approvals, and promotion versus suspension, removal or account deletion. A synthetic notification failure checks approval rollback.

## Integration request and remaining decisions

**Request to Integration.** Record D-007, D-008 and D-009 as approved in the canonical governance and update the F1.2 transition record to supersede its pending-policy language. Use the Product Owner’s F1.2 Approved Product Decisions Addendum as authority. Preserve the existing active-membership, moderation, ownership and production gates. This handoff is the dependency request for the canonical document owner.

No Contracts dependency is required for these decisions. Keep existing 0.7.0 pins and use the approved 0.8.0 candidate only in disposable assembly. Any future state, action or transport expansion goes through PH1-CTR-02. Platform intervention beyond current authority and expanded state-specific manager permissions remain undecided. Ownership transfer and closure belong to F1.3. Invitations and activity-specific delegation remain deferred. Category taxonomy and canonical geography remain gated.

Production remains blocked under the existing rollout restrictions.
