# VECI-BE-004 F1.3 Backend handoff

**READY FOR INDEPENDENT REVIEW.** The Backend implementation covers the approved D-010–D-016 scope. Independent Integration acceptance and production release remain separate.

| Item | Exact value |
| --- | --- |
| Branch | `codex/veci-be-004` |
| Accepted Backend base | `707286e652e86bb0f88cb9a7357019d1fcc11abe` |
| Integration approval | `20466be97d6f5ce49efbdeab88d038a18742a8e4` |
| Contracts source | `b0bf066b222d79dcc73e859030fc543c094480a7` |
| Contracts artifact | `@ndrs92/contracts@0.9.0` [approved tarball](C:/Users/acami/.codex/artifacts/veci/PH1-CTR-03/b0bf066b222d79dcc73e859030fc543c094480a7/ndrs92-contracts-0.9.0.tgz) |
| Artifact SHA-256 | `81C04F477B6CA5CF4131E265F5937131F6A8B46BC1833EB77714159E4A216A78` |
| Source scope | `apps/backend/**` |

## Batches and exact implementation commits

| Batch | Status | Commit |
| --- | --- | --- |
| A · Ownership transfer | Complete. Eligible Owner initiates and the named Admin consents or declines. Assignment, former-Owner demotion and request update commit together. | `4dc17c9bf52a78673c8339810287cda7975d9d90` |
| B · Owner deletion and suspension | Complete. Owner removal, organizer eligibility, Publication, Event continuity and suspension notices ship together. | `46488f76b5356be4ffe79ac8536c4bb00edf5345` |
| C · Recovery | Complete. Applicant, named successor consent, platform review and assignment are independently represented. | `1b1feb92b0d935cf3379eae0d602bac1eba9dc10` |
| D · Voluntary closure | Complete. Owner request and platform decision preserve resources and unpublish only on approval. | `fb94b0f20faf523d0f009aeed39d26350b1194ac` |
| E · Continuity and integration | Complete. Transactional safeguards on organizer and Community operations and deterministic tests, including a two-process race. | `bfc61bce2b3ff6d924ee4eb0ac4469eb2dbe639a` |

## Decision compliance and transitions

| Decision | Implemented behavior |
| --- | --- |
| D-010 | Active eligible Owner proposes a different active Admin. Only that named successor can accept. The transaction rechecks the Owner pointer, active membership roles, accounts, moderation and ownership generation. |
| D-011 | After existing Business, Freelancer and Event creator safeguards pass, account deletion suspends owned Communities, clears the owner pointer and personal references, and unpublishes in the same transaction. |
| D-012 | Recovery requires explicit named-successor acceptance and platform approval. Assignment restores the pre-suspension operational status and preserves independent moderation conditions. Previously published Communities are republished only when still eligible. |
| D-013 | Voluntary transfer moves the previous Owner to an active ordinary Member edge. Both edges and the owner pointer are updated together, preserving the member count. |
| D-014 | Eligible Owner submits closure. Rejection preserves operations and Publication. Approval stops Community operations and unpublishes while retaining collective resources, linked Events and attendance. |
| D-015 | New attendance shares the organizer write guard and fails while ownerless. Event dates, locations, descriptions and registrations remain, subject to existing personal-reference cleanup. Attendees receive committed suspension notices. |
| D-016 | An active local Admin may request recovery. Request creation records the applicant and candidate and grants no operational authority. The assignment transaction revalidates both roles. |

| Transition | Owner pointer and role effect | Lifecycle and Publication effect |
| --- | --- | --- |
| Transfer pending or declined | Unchanged | Owned. Current visibility and moderation remain in force. |
| Transfer completed | Named Admin becomes active Owner. Previous Owner becomes active Member. | Owned. Preserves identity, Publication and counts. |
| Owner deletion | Null pointer, deleted account membership removed, affected membership counts reconciled. | Ownerless and suspended. Community Publication is unpublished. |
| Recovery pending, rejected or declined | Null pointer | Ownerless. Community and organizer restrictions remain. |
| Recovery completed | Named active Admin becomes Owner. Applicant retains their original role unless they are the named successor. | Owned. Prior status and current moderation determine operational and Publication eligibility. |
| Closure pending or rejected | Unchanged | Current state remains in force. |
| Closure approved | Existing Owner remains recorded until any later account deletion clears the pointer. | Closed, nonoperational and unpublished. |
| Closed Owner account deletion | Null pointer and personal references cleaned | Closed remains closed. No suspension notices. |

## API and authorization

Routes are relative to `/api/v1`. All lifecycle responses use the approved Contracts schemas. Authenticated private responses use `Cache-Control: private, no-store`.

| Surface | Routes and authorization |
| --- | --- |
| Transfer | `/communities/v2/:communityId/lifecycle/transfers` creates for the Owner. Record reads admit the proposing Owner or named successor. `/:requestId/consent` admits only the named successor. |
| Recovery | `/communities/v2/:communityId/lifecycle/recoveries` creates for an eligible local Admin. Applicant and named successor may read. Only the named successor can use `/:requestId/consent`. |
| Closure | `/communities/v2/:communityId/lifecycle/closures` creates for the eligible Owner. Record reads admit the submitting Owner. |
| Platform review | Authenticated VECI administrators read recovery and closure records and submit `/:requestId/review` under `/admin/communities/v2/:communityId/lifecycle`. Service review transactions recheck the platform role. |
| Lifecycle read | `GET /communities/v2/:communityId/lifecycle` admits active local Owners/Admins. The corresponding `/admin` route admits platform administrators. |
| Suspension notices | `GET /communities/v2/notifications/suspensions` serves only the signed-in recipient. |

Every record lookup is bound to the path Community. Authorized retries of the same accepted decision return the saved response for that decision, including after another recovery decision. Stale revisions and incompatible transitions return the approved lifecycle 409 codes. Existing authorization, unrelated deletion and Event availability error envelopes remain in use.

## Persistence, deletion and Event continuity

- Community records retain existing legacy fields and add a lifecycle discriminator, ownership generation, and private suspension metadata. Existing records default to owned. Owned documents require an actual Owner pointer. Ownerless documents require a null pointer, suspended status and a transition ID. Closed documents cannot be active.
- Lifecycle requests persist private participant roles, revisions, suspension generation and per-decision replay receipts. Startup ensures the Community/kind index and sparse applicant, Owner, successor and decision-actor indexes. Account deletion unsets deleted identity references and hides participant-redacted requests.
- User, Community and membership writes serialize account deletion, role changes, voluntary transfer, recovery, closure, organizer attendance and Community operations across processes. Existing member, Publication and Event models are reused. Community-organized Event mutations share the lifecycle guard, while platform Event moderation remains independent.
- Suspension notices use the existing unique recipient/event key index and a recipient/type/date read index. The versioned key hashes the Community ID, Event ID and committed suspension transition ID. Suspension, Publication changes and notice rows commit together. Notices become readable after commit, and recipient deletion serializes against notice insertion. The legacy list and mark-read routes filter suspension notices out.
- A Community-linked Event with a different creator survives Owner account deletion without Event mutation. The existing required Event creator reference retains `ACCOUNT_HAS_OWNED_RESOURCES` for deletion of that creator, including a Community Owner who is also the Event creator. Existing Business and Freelancer safeguards also remain. No new creator-redaction or quota policy was introduced.
- Legacy and Foundation projections omit ownerless and closed records where they expose operational Communities and retain existing strict schemas. Existing Event availability and visibility checks still apply. No Event cancellation, expiry, retention, restoration-from-closure or new suspended Event visibility policy was introduced.

## Validation

- Node 26.13.1 with the approved 0.9.0 tarball over locked 0.7.0 dependencies in a disposable assembly. MongoDB 8.2.6 replica sets ran on loopback with runtime downloads disabled.
- Targeted A, B, C and D replica-set suites passed. E validated same-command concurrent acceptance and stable replay, transfer losing to account deletion across two actual Backend processes, transfer losing to Admin demotion, closure losing to transfer, registration and suspension in both commit orders, notice deduplication on transaction retry, notice versus recipient deletion, competing recovery approvals, preexisting moderation and persistence/Publication rollback.
- Backend emit and standalone TypeScript `--noEmit` passed. Full Backend Jest passed **170/170 in 22 suites**. All **119/119 approved Contracts tests in 8 suites** passed, including 34 lifecycle tests. A separate live Foundation compatibility assertion passed using the exact installed Contracts 0.7.0 parser. [Backend report](C:/Users/acami/AppData/Local/Temp/veci-be-004-f13/backend-results.json) · [Contracts report](C:/Users/acami/AppData/Local/Temp/veci-be-004-f13/contracts-0.9-results.json) · [0.7.0 parser report](C:/Users/acami/AppData/Local/Temp/veci-be-004-f13/legacy-0.7-results.json)
- The initial full run found a stale hydrated document version during Foundation profile changes and a raw test organizer with no Owner. Returning the current version after the lock and giving that fixture a real Owner and active Owner edge resolved the failures. The optional-session implementation also preserves nontransactional membership reads.
- Official preflight used the tracked `0.7.0` manifests, the assigned physical checkout and a local test MongoDB URI. The checked-out branch has only authorized Backend changes. `git diff --check` passed. No source changes were made to Contracts, consumer pins, root lockfiles, shared governance or other worktrees.

## Reproduction and independent review

From the assigned workspace, run the official clean preflight with `NODE_ENV=test`, `MONGO_URI=mongodb://127.0.0.1:27017/veci_be_004` and `node scripts/veci-preflight.mjs codex/veci-be-004 apps/backend 0.7.0 --worktree=C:/Users/acami/.codex/worktrees/veci-be-004/monorepo --clean --local-backend`. Export the committed tree to scratch, run locked offline `npm ci` there and verify the tarball digest before extracting its package into scratch `packages/contracts` with `tar -xf <approved-tarball> --strip-components=1 -C packages/contracts`. Use the scratch root TypeScript and Jest binaries directly so the legacy root build wrapper cannot rebuild the 0.7.0 distribution over the approved artifact.

Integration can independently verify the exact commits, run the recorded lifecycle races against the approved tarball, and review the retained Event creator safeguard and high-volume suspension workload before release. Notice insertion is transactional and bounded by the same 15-second database transaction deadline. A failed notice transaction rolls the account deletion and suspension back, allowing a safe retry. Production and client opt-in rollout remain subject to separate approvals.
