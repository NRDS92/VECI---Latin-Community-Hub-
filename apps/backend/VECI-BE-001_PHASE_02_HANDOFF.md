# VECI-BE-001 Phase 0.2 handoff

**Recommendation — return the Backend changes for independent integration review. Production rollout remains blocked.**

The assigned Backend branch is `codex/veci-be-001`, based on `e521f89` and `13c3c22`. All tracked changes are under `apps/backend/**`. The independent review was read in place. Contracts stays at `@ndrs92/contracts 0.7.0`.

## Findings and reproduction

| Finding | Disposition | Baseline evidence and correction |
| --- | --- | --- |
| FIX-001 / BE-01 | RESOLVED | On `e521f89`, Event publication fan-out selected recipients, then paused before writing. Deletion committed in the gap and the upsert recreated a reference to the deleted User. Notification persistence now writes the recipient User inside the same transaction as the upsert. Membership decision notifications use the same guard inside their existing transaction. Announcements write the active Post too, so deletion-driven redaction and notification cleanup conflict with fan-out. |
| FIX-002 / BE-02 | RESOLVED | On `e521f89`, report resolution accepted a reviewer ID and paused before its write. Deletion committed first, and the report stored the deleted ID. Community, report, Event, Business and Freelancer moderation now coordinate on the reviewer User in the transaction that writes the moderation state. Membership actions already held the actor lock. Business `verification.verifiedBy` has a schema path and deletion cleanup but no current Backend writer was found. Existing deletion cleanup still clears optional IDs and retains the review state, time, reason and resolution text where the record remains. |
| FIX-003 / BE-03 | RESOLVED | On `e521f89`, registration read an approved organizer, then paused. Suspension committed and the registration still committed because neither operation wrote a shared document. Registration now conditionally updates the eligible organizer inside its transaction. Both the explicit organizer and legacy Business ID paths participate. Hydrated legacy Events can expose an empty nested organizer, so the guard checks its fields before falling back to the legacy Business ID. Existing Event writes on new registrations and the User write provide the corresponding conflicts for Event and account changes. |
| FIX-004 / BE-04 | RESOLVED locally · BLOCKED for production rollout | Phase 0.1 reproduced `E11000` building the required attendance unique index against duplicate fixtures. Phase 0.2 adds a read-only audit and tests that startup fails closed with the affected collection identified. Production requires authorized inventory and remediation review. |

## Coordination and compatibility

The systems share a MongoDB write target for each invariant. A race either commits the guarded operation first, allowing deletion to remove its references, or causes a write conflict. On retry the transaction reevaluates the condition, such as a missing recipient or an ineligible organizer. Organizer suspension that commits before new attendance precludes that attendance. Earlier valid attendance remains. The attendee lock and unique key retain idempotency, and the attendance and counter still commit together.

The driver bounds retries and commit for the new account transaction helper, Community moderation, and each notification recipient transaction to 15 seconds. Existing transaction paths retain their existing driver limits. Fan-out uses one transaction per recipient and one reusable session, so deletion of one account does not invalidate already committed notifications for other recipients. On failure, a repeat invocation is safe because the unique notification key and upsert are preserved. Provider publication callbacks run outside retryable transactions where they previously ran after persistence.

Alternatives considered were a second existence read, a process-local mutex, and a single transaction for an entire fan-out. A second read still permits a race under snapshot isolation, a process-local lock cannot cover multiple instances, and one large transaction would retain all recipient locks until it completes. Freelancer moderation now uses the existing session-aware Publication operations for both state and publication. This avoids a later compensating write reintroducing an optional reviewer ID.

Contention is per recipient, reviewer, Event and organizer. A busy organizer serializes competing registration writes and lifecycle changes. Fan-out latency grows with recipient count because writes are sequential. Measure both under isolated, representative load before rollout. The internal organizer document version changes without advancing its public update timestamp. There are no new ownership-transfer, closure, attendance-cutoff, or historical retention rules. Existing success envelopes and ownership conflict responses remain unchanged.

## Regression coverage and validation

| Stage | Exact command and result |
| --- | --- |
| Clean baseline at `e521f89` | `npm test -- --silent --runInBand apps/backend` passed **124 tests in 21 suites**. `npm test --workspace=@ndrs92/contracts` passed **55 tests in 6 files**. This baseline used Node `v22.20.0`. |
| Independent baseline reproduction | A temporary Node probe against the clean Backend build reproduced each race using barriers and disposable MongoMemory. The probes observed a notification referencing a deleted User, attendance committed after organizer suspension, and a reviewer reference written after deletion. |
| Final build and type check | `npm run build` and `npx --no-install tsc --noEmit` passed on Node `v26.13.1`, including both Contracts builds. |
| Final Backend | `npm test -- --silent --runInBand apps/backend` passed **136 tests in 22 suites** on Node `v26.13.1`. |
| Final Contracts | `npm test --workspace=@ndrs92/contracts` passed **55 tests in 6 files** on Node `v26.13.1`. |
| Audit guard | `node dist/scripts/audit-required-indexes.js` with a synthetic non-loopback URI exited 1 before contacting a service. |
| Git and preflight | `git diff --check e521f89 HEAD`, Backend-only scope validation and the clean-worktree preflight with Contracts `0.7.0`. |

The replica-set tests used cached MongoDB `8.2.6`, synthetic credentials, `NODE_ENV=test`, a loopback-only test configuration, and `MONGOMS_RUNTIME_DOWNLOAD=false`.

The maintained tests use barriers at recipient and reviewer writes, the announcement Post guard, organizer eligibility writes and attendance insertion. They cover deletion-first and overlapping notification-first ordering, rollback and idempotent retry, post redaction, reviewer cleanup and rejection across moderation domains, Community/Business/legacy organizer transitions, and Event block/delete winning the race. Existing coverage retains active nonmember attendance, membership authorization, cleanup and reply preservation, ownership conflicts, moderation/Publication rollback, and rate limits. The isolated index suite verifies duplicate counts, counter drift, redaction of key values and fail-closed startup.

## Read-only index rollout

1. **Assess.** Build the Backend and run `node dist/scripts/audit-required-indexes.js` with `VECI_INDEX_AUDIT_URI=mongodb://127.0.0.1:<port>` and `VECI_INDEX_AUDIT_DB=veci_<snapshot>` against a verified isolated snapshot. For an authenticated local copy, set `VECI_INDEX_AUDIT_USER` and `VECI_INDEX_AUDIT_PASSWORD` for a read-only account, with `VECI_INDEX_AUDIT_AUTH_SOURCE` if authentication uses a separate database. The CLI connects only to a literal local endpoint. It never uses the application Mongo URI.
2. **Classify.** Compare expected key and option specs with the authorized read-only index catalog. The script audits the unique keys declared by all explicitly awaited models and emits collection/index names, total group and conflict counts, and bounded anonymous group sizes. Review array-valued legacy keys separately. Also inventory the existing Community slug constraint, which is not part of the explicit startup model list.
3. **Approve remediation.** The database owner selects canonical rows and resolves duplicates or option conflicts under an approved change. Establish retention rules before removing moderation or ownership records.
4. **Reconcile.** Compare attendee/member counters to distinct participation/active membership. Recompute approved counters after remediation while controlling concurrent writers, and repeat the audit. Review orphan references and any pre-existing Business engagement drift separately.
5. **Create and verify indexes.** Rehearse on a copy, then prebuild compatible indexes through separately authorized change control. Verify uniqueness, key order, collation, sparse/partial options and index-build privileges. The application still refuses to start on a required index failure.
6. **Roll application instances.** Canary while retaining previous capacity. Monitor startup errors, response latency and transaction retries.
7. **Verify.** Confirm the catalog, counter consistency, duplicate handling, and account/reference invariants through approved post-rollout checks.
8. **Recover.** Halt on duplicate or option errors and retain or restore the previous application image. Keep compatible indexes in place unless a separate rollback review approves reversal.

The audit is observational. It exits 2 for reported conflicts or drift, 1 for an execution failure, and 0 for a clean result. It discloses counts rather than user IDs or key values. Production database access and remediation were outside this task.

## Files and local commits

- `8a2272ab02dad3bb2a189147206b9c1e2decf0f9` updates `modules/users/active-account-lock.ts`, `modules/community/community.service.ts`, `community.forum.service.ts`, `community.e2e.test.ts`, `modules/event-analitycs/eventAnalytics.service.ts`, `modules/admin/events/events.admin.service.ts`, `modules/admin/business/business.admin.service.ts`, `modules/freelancer/freelancer.service.ts`, and `shared/moderation/moderation.document.service.ts` under `apps/backend/src`.
- `ca3751f2d1e38a405e0235df847214084df036e7` updates `config/database.ts` and adds `config/database-indexes.ts`, `config/database-indexes.test.ts`, and `scripts/audit-required-indexes.ts` under `apps/backend/src`.

## Dependency requests and remaining blockers

| Request | Owner | Acceptance |
| --- | --- | --- |
| PH02-INT-01 | Integration and database owner | Review the Backend patch independently, verify the hosted Node/MongoDB topology and privileges, perform the authorized read-only inventory, approve remediation and rehearse the rollout. |
| PH02-INT-02 | Integration | Confirm cross-client error behavior and the supported Web bearer-token flow from Phase 0.1. Coordinate under Contracts 0.7.0. |
| PH02-PROD-01 | Product | Decide consent-based ownership transfer, required-reference lifecycle, audit retention and the Event cutoff. Existing ownership conflicts remain in force. |
| PH02-BE-01 | Backend and Integration | Characterize contention and fan-out latency on representative isolated data. Durable delivery and unrelated in-flight Business engagement writes remain separate follow-ups. |

Hosted production runtime, actual data and index catalog, provider isolation, and cross-client staging were unavailable for verification. The local results validate the repository's declared Node 26 target.
