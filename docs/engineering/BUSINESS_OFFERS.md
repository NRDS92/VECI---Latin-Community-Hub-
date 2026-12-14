# Business Menus and Happy Hours

BUS-002-B1 and B2 add independent Business resources. The parent Business, its current owner, status, moderation, and BUSINESS Publication remain authoritative. Existing Business request and response schemas, legacy menu and document fields, uploads, Events, and Discovery keep their existing representations. No Business backfill is required.

## Approved behavior

- Eligible businesses use category `food` with `restaurant`, `bar`, or `cafe`. Eligible pending businesses may draft privately. Publication requires an active, approved, published parent. Unknown categories and timezones are rejected for the relevant operations.
- Owners control publication and cannot override an admin hide. An admin restore clears the hide and makes the resource private. Recovery from removal also makes the resource private and preserves any hide.
- Menu items use EUR minor units, including zero. Sections, items, and attachments keep array order. Legacy documents and menu links are outside the new editor. New external destinations are untrusted HTTPS URLs without embedded credentials. The Backend never fetches them.
- Happy Hours may overlap and run outside configured opening hours. A warning is returned to the owner editor only when a reliable weekly opening schedule establishes the discrepancy.
- Removal suppresses content immediately. The owner can recover a child of an existing parent for up to 30 days. Hard-deleted parents cannot be recovered through this API.

## Persistence and concurrency

`BusinessMenu` has a unique business ID. `BusinessPromotion` has a business/state/ID index for public reads, a business/ID index for management cursors, and a partial unique business/idempotency-key index for creation retries. Both collections use a TTL index on `removedUntil`. TTL deletion is asynchronous. All API access and recovery respect the deadline independently of TTL timing.

Each resource has a private draft, a published snapshot, an owner lifecycle state, independent admin visibility, and a monotonically increasing revision. A publish transaction replaces the snapshot without changing the draft. Owner and admin mutations use revision compare-and-set. Sensitive writes update the parent and, for publish/resume, the parent Publication inside the same transaction. Public reads check the parent, Publication, and child in one database snapshot. The parent mutation does not alter its public timestamp or fields. Startup verifies the menu, promotion, report, and moderation indexes before reporting readiness. Business deletion and child withdrawal now commit atomically. Account deletion removes report identifiers and redacts actor references in offers and moderation audit records. Retention for moderation reasons and legal preservation needs an operational policy before release.

Initial limits are 20 sections, 200 total items, 20 attachments, 30 retained promotions, and 512 KiB BSON for the full menu including both snapshots. The scoped transport accepts up to 1 MiB JSON before schema and BSON bounds. Test the maximum persisted menu and the compound index against a representative replica set before release.

## Contracts and routes

Strict schemas are additive exports from `business-offers.schema.ts`. Owner and public projections are separate. Public responses omit storage IDs, drafts, owner identities, reports, and moderation audit fields. The package and the root, Web, Mobile, and Admin pins are aligned at 0.13.0. This release adds the strict `BusinessOfferAdminPromotionListResponseSchema` export and preserves the existing response schemas. The installed Backend and client workspaces all resolve to packages/contracts. The root lockfile changes only these four consumer pins and the workspace version. Registry publication requires separate authorization.

Paths below are relative to `/api/v1`. Every new resource response uses `Cache-Control: no-store`. Successful responses use `{ success: true, data }`. Owner and admin resource responses expose a quoted revision via ETag.

| Scope | Path and methods | Authorization |
| --- | --- | --- |
| Public Menu | GET `/public/businesses/:businessId/menu` | Anonymous. Parent and snapshot must be visible. |
| Public Promotions | GET `/public/businesses/:businessId/promotions` | Anonymous. Parent must be visible. Returns relevant active/upcoming snapshots. |
| Owner Menu | GET, PUT, DELETE `/business/:businessId/menu`. POST `/publish`, `/withdraw`, `/recover` on that resource. | Current owner. First PUT uses `If-None-Match: *`. Later writes require `If-Match: "<revision>"`. |
| Owner promotions | GET, POST `/business/:businessId/promotions`. GET, PUT, DELETE `/:promotionId`. POST `/publish`, `/pause`, `/resume`, `/withdraw`, `/recover` on the individual resource. | Current owner. List accepts `cursor`. Creation requires an `Idempotency-Key`. Existing-resource writes require `If-Match`. |
| Reporting | Authenticated POST `/reports` under the public menu and individual promotion paths. | Reportable content must currently be visible. A user can file one report per resource. |
| Platform promotion listing | GET `/admin/businesses/:businessId/promotions` | Current platform admin. Accepts an optional `cursor` and returns `items` and `nextCursor`. Retained draft, published, paused, withdrawn, and hidden promotions are included with report counts. The listing is independent of public offer exposure. |
| Platform moderation | GET `/moderation` and POST `/hide`, `/restore` under `/admin/businesses/:businessId/menu` or `/admin/businesses/:businessId/promotions/:promotionId`. | Current platform admin. Writes require reason and revision. Inspection includes recent audit and reports. |
| Menu assets | POST `/business/:businessId/menu/assets` and GET `/business/:businessId/menu/assets/:assetId/preview`. | Owner-scoped, fail-closed capability placeholders. They do not consume a file or return a delivery URL. |

Missing revision returns 428 and stale revision returns 412. Ineligible writes and disabled capabilities return 403. Cross-business IDs and inaccessible public content return 404. Illegal transitions, conflicting idempotency keys, and resource limits return 409. Invalid inputs return 400 and oversized transport payloads return 413. Authenticated owners can read revisions and perform withdrawal, removal, or pause during disablement. Administrators can always hide.

## Scheduling

Business country is trusted from the persisted Business location. German location variants resolve to Europe/Berlin. For other countries, publication is withheld until there is an approved reliable resolver. Weekdays and inclusive validity dates refer to the local start day. End times before start mean overnight. Equal wall times are invalid. Availability uses a supplied clock and yields concrete UTC boundaries over a start-inclusive, end-exclusive interval. Nonexistent wall times move forward by the DST gap. Repeated starts choose the earlier instant, repeated ends the later instant. Collapsed or inverted DST intervals are skipped. The DST default requires owner acceptance before public enablement. No time-based state updates are persisted.

## Capability and release gates

BUS-002-C1 adds Contracts 0.14.0. Existing offer responses are unchanged. Owner-only GET requests to the menu, promotion collection, or individual promotion path with a `/capabilities` suffix return separate permissions for draft management, publication, assets, and safety actions. The resource response reports the stored snapshot's revision as `publishedRevision`, or null when no snapshot exists. The UI treats an unavailable capability response as disabled.

The private draft exception requires `BUSINESS_OFFER_DRAFT_ACCEPTANCE_ENABLED=true` and one `BUSINESS_OFFER_DRAFT_ACCEPTANCE_GRANT` value in the form `ownerId:businessId:YYYY-MM-DDTHH:mm:ss.sssZ`. The two IDs are lowercase ObjectIds, and the UTC expiry must have millisecond precision. Absence, malformed values, expiry, ownership transfer, or a switch other than true denies the exception. The save transaction retains ownership and eligibility checks. Only draft create and update use this path. An existing resource must have draft state and no published snapshot. Revision requirements and promotion idempotency still apply.

Leave the switch and grant unset for the Backend-first release. Approval of the exact owner ID, Business ID, and expiry is required before activation. Unsetting the switch revokes the exception once the effective process configuration changes. The exception never grants publication, resume, recovery, or assets. Safety actions retain their existing policy. Auditing emits the actor, Business, offer kind, operation and allowed or denied outcome without draft bodies or grant configuration. Complete the authenticated capability smoke check before enabling any grant.

- `BUSINESS_OFFERS_MANAGEMENT_ENABLED=true` permits draft creation and editing.
- `BUSINESS_OFFERS_PUBLIC_ENABLED=true` permits public reads. Owner publish/resume require both switches.
- `BUSINESS_MENU_ASSETS_ENABLED=true` requests asset functionality. The current build still returns provider unavailable because no accepted delivery and malware scanner implementation is configured. Both attachment and publication reject uploaded asset references even when this flag is set.
- Flags default off. No deploy environment changes are part of this candidate.

B3 contains the scoped registry model and fail-closed API gates. An isolated reconciliation primitive preserves references in either snapshot and retries provider removal through an injectable adapter. Operational staging, trusted content detection and image re-encoding, PDF malware handling, signed delivery, and verified provider deletion remain incomplete. Keep them off until isolated provider verification proves unauthorized access denial, file validation, cross-business boundaries, expiration, withdrawal and admin-takedown revocation, CDN behavior, and cleanup. Record the observed revocation window. Legacy public upload URLs are never accepted as proof of ownership.

Web and Mobile must fetch child resources independently of the Business profile, display no empty sections when unavailable, and use the public Business ID for requests. External link destinations should be visible before opening. Management needs revision-aware editors and conflict handling. Admin needs a Business-scoped report and audit view plus hide/restore. Launch is gated on the actual Admin and reporting client workflows. Future caching must respect the next availability transition, admin actions, parent visibility, and asset access expiry. No stale-on-error for removed content.

Before release, verify the Render SHA, branch, build/start commands, deploy controls, health, Mongo transaction support, eligible fixtures, index creation and backup. Rehearse flag disablement and rollback against the pinned previous artifact, preserving additive collections and drafts. Verify old strict responses first, then anonymous checks for absent and hidden content. Keep production writes under separately authorized owner acceptance, consistent with the [release governance](CONTINUOUS_DEVELOPMENT_AND_RELEASE_GOVERNANCE.md).


## Final isolated release acceptance

Baseline 90a2336fc5c87d47c6478544416af00fa40ca077. Node 26.13.1 clean-installed the workspace and resolved one Contracts 0.12.0 workspace copy for Backend, Web, Mobile, and Admin. The archived 0.11.1 entry point and the candidate have all 158 previous runtime export names in common.

| Validation | Result |
| --- | --- |
| Backend Jest | 227 passing tests in 26 suites, including the isolated Mongo replica-set lifecycle, moderation, retention, privacy, and schedule checks |
| Contracts Vitest | 246 passing tests in 14 files |
| Web Vitest | 175 passing tests in 36 files |
| Mobile Jest | 46 passing tests in 11 suites |
| Admin Vitest | 15 passing tests in 2 files |
| TypeScript and builds | Backend and Contracts type checks and builds passed. Web, Mobile and Admin type checks passed. Web and Admin production builds and the Android JavaScript export passed. No native build. |
| Targeted lint and Git diff check | Passed |

The startup rehearsal used the actual candidate and an archived build of the exact baseline with its own Contracts 0.11.1, against the same disposable Mongo replica set. With all new controls unset, the candidate served the existing Business, Event and Discovery routes. The old strict schemas parsed the legacy payloads. The isolated enabled run published menu and promotion fixtures. The subsequent disabled run still permitted owner withdrawal and admin hide. Asset endpoints remained disabled. The baseline then served identical legacy payloads, returned 404 for new resource URLs, and produced zero profiled operations against additive offer collections. Database snapshots of the parent Business, menu, and promotion matched across rollback. Restoring the candidate preserved both drafts and moderation state.

The rehearsal caught an accidental change to the version field in the legacy public Publication envelope. The publication guard now restores the previous field value within the same transaction after taking the write lock. Tests verify the public metadata stays unchanged.

Admin integration uses the platform admin role with the existing authentication guard. The moderation endpoint gives revision, state, visibility, audit history, and recent report reasons. Hide and restore require the current If-Match revision and a trimmed three-to-500-character reason. Restore leaves the resource private. The current inspection response exposes metadata and report reasons. An Admin preview of hidden content or a per-report disposition workflow would require separately scoped Backend support if demanded by the accepted operational policy.

Conditional GO for a flags-off Backend release after deployment authority and provider preflight. Confirm Render's active and rollback artifacts, required Mongo permissions and indexes, monitoring, and effective disabled controls. Public enablement still requires accepted Admin and reporting operations. B3 additionally requires isolated Cloudinary private-preview, file-validation, malware, and revocation evidence.

Rehearsal harness and baseline build are in the ignored local dist/bus-002-rollback directory. The harness stops each listener and disposable database when finished.
