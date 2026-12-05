# PH1-CTR-03 F1.3 Contracts candidate

`@ndrs92/contracts@0.9.0` adds opt-in private lifecycle transports for D-010 through D-016. The approved 0.8.0 Foundation projections and the strict 0.7.0 surfaces remain available at the package root.

## Versioned Backend wiring

The paths below are proposed relative to `/api/v1`. Every read and command requires the appropriate authenticated actor and record-scoped authorization. Resolve authenticated actor IDs in Backend. Treat the response records as private.

| Operation | Proposed route | Request schema | Success schema |
| --- | --- | --- | --- |
| Owner proposes a transfer | POST `/communities/v2/:communityId/lifecycle/transfers` | `CreateCommunityOwnershipTransferRequestSchema` | `CommunityOwnershipTransferResponseSchema` |
| Owner or named successor reads a transfer | GET `/communities/v2/:communityId/lifecycle/transfers/:requestId` | Path IDs | `CommunityOwnershipTransferResponseSchema` |
| Named successor decides the transfer | POST `/communities/v2/:communityId/lifecycle/transfers/:requestId/consent` | `DecideCommunityOwnershipTransferRequestSchema` | `CommunityOwnershipTransferResponseSchema` |
| Eligible local Admin applies for recovery | POST `/communities/v2/:communityId/lifecycle/recoveries` | `CreateCommunityRecoveryRequestSchema` | `CommunityRecoveryResponseSchema` |
| Authorized actor reads a recovery | GET `/communities/v2/:communityId/lifecycle/recoveries/:requestId` | Path IDs | `CommunityRecoveryResponseSchema` |
| Named successor gives or declines recovery consent | POST `/communities/v2/:communityId/lifecycle/recoveries/:requestId/consent` | `DecideCommunityRecoveryConsentRequestSchema` | `CommunityRecoveryResponseSchema` |
| Platform administrator reviews recovery | POST `/admin/communities/v2/:communityId/lifecycle/recoveries/:requestId/review` | `ReviewCommunityRecoveryRequestSchema` | `CommunityRecoveryResponseSchema` |
| Eligible Owner requests closure | POST `/communities/v2/:communityId/lifecycle/closures` | `CreateCommunityClosureRequestSchema` | `CommunityClosureResponseSchema` |
| Authorized actor checks closure status | GET `/communities/v2/:communityId/lifecycle/closures/:requestId` | Path IDs | `CommunityClosureResponseSchema` |
| Platform administrator reviews closure | POST `/admin/communities/v2/:communityId/lifecycle/closures/:requestId/review` | `ReviewCommunityClosureRequestSchema` | `CommunityClosureResponseSchema` |
| Authorized actor reads lifecycle state | GET `/communities/v2/:communityId/lifecycle` | Path ID | `CommunityLifecycleResponseSchema` |
| Attendee reads their suspension notices | GET `/communities/v2/notifications/suspensions` | Authenticated recipient | `CommunitySuspensionNoticesResponseSchema` |

Treat path identifiers as opaque strings using existing ID conventions. Bind every request ID to its path Community before authorization and lookup. Recovery read authorization can use the applicant, named successor or platform review scope. Closure reads can use the requesting Owner or platform review scope. Registration and application alone grant no general management authority.

Use the record revision as an optimistic concurrency precondition on decisions. An authenticated, authorized replay of an already applied decision with the same request ID, actor, action and original expected revision returns the recorded successful response. Check replay before rejecting a stale revision. A stale revision yields HTTP 409 with `COMMUNITY_LIFECYCLE_STALE_REVISION`. An incompatible decision or current lifecycle state yields HTTP 409 with `COMMUNITY_LIFECYCLE_CONFLICT`. Keep conflicts free of private record details and apply existing authentication and authorization error behavior.

Revalidate eligible Owner and active Admin roles, accounts, lifecycle state and applicable moderation restrictions at the transaction boundary. Transfer completion assigns the named successor as Owner and demotes the prior Owner to ordinary Member in the same transaction. The transfer record's `ownerId` identifies the proposing Owner even after completion. Recovery stores applicant identity, successor consent and platform review separately. Only an explicit consent command authenticated as the named successor records consent, including if the applicant is also the named successor. Mark assignment completed only after transactional ownership assignment. Preserve independent moderation restrictions and reconcile Publication on ownerless suspension, recovery and closure. An approved closure stops operations, and a rejected closure leaves operations governed by their existing state.

Keep ownerless and closed records out of operational legacy and Foundation projections. Use the private ownerless variant with `ownerId: null`, `status: "suspended"` and the approved machine-readable reason. The closed variant identifies approved voluntary closure. Remove personal references when required by account deletion. On the existing account deletion and Event registration routes, retain their current response and error envelopes and apply unrelated safeguards. Keep existing Event fields and registrations subject to personal-reference cleanup. While ownerless, block new attendance through the organizer eligibility gate. On recovery apply the ordinary organizer and Event gates. Community membership is unnecessary for Event registration.

## Suspension notice deduplication

Create one notice per affected attendee and Event for each committed ownerless suspension. Persist a stable transition ID for that suspension. Derive `eventKey` as `community_suspended:v1:` followed by lowercase SHA-256 hex of the UTF-8 JSON array `[communityId, eventId, transitionId]` using compact JSON encoding. Use the existing recipient-scoped uniqueness key `(userId, eventKey)` and reuse it during delivery retries. Include the Event ID and Community ID in the opt-in notice. Keep the transition ID and private reason out of the notice. Schedule delivery from the committed transition and apply the existing recipient deletion guard. Keep suspension notices out of the strict legacy notification feed.

## Local consumption

Integration reviews and approves the exact source commit, tarball and SHA-256 before Backend activation. Install the locked 0.7.0 dependencies in scratch and overlay the candidate only there. For a fresh standalone consumer use `npm install --offline --ignore-scripts --no-save --no-package-lock <absolute-tarball-path>` with the approved cache. For a monorepo assembly, replace the scratch `node_modules/@ndrs92/contracts` workspace link with the extracted tarball package directory so existing pins and lockfiles remain untouched. Import the named schemas and inferred DTOs from `@ndrs92/contracts`.
