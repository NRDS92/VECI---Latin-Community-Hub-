# F1.4 independent acceptance and media handoff

**BLOCKED.** The opt-in edit route lets an ordinary active Member convert their own post into a public announcement. Legacy edit and opt-in creation deny the equivalent action. This is a mandatory text authorization failure. F1.4 text acceptance remains open and production remains blocked.

| Item | Reviewed value |
| --- | --- |
| Candidate | `95acc587e4e4da870b12211ac3b26d4a0f36f208`, `codex/veci-be-005` |
| Accepted Backend base | `9bff66e1b9f4af6cb386a4ea2b661f0e922192ed` |
| Contracts | `@ndrs92/contracts@0.10.0` from `fe900e114d1f0e279bf44fa5f98b813596833a77` |
| Approved artifact SHA-256 | `09D0C2E924EC790E33E2DC949320CE504AF241CCA209A237495876FB49889F66` |
| Scope | 11 changed paths, all under `apps/backend/**` |

## Independent gates

| Gate | Decision | Evidence |
| --- | --- | --- |
| A · Product compliance | **FAIL** | Ordinary active Member creates a normal public post. The opt-in edit can make that post a public announcement although the equivalent creation and legacy edit return 403. The other covered publishing settings and transition assertions passed. |
| B · Runtime authorization and privacy | **FAIL overall** | Internal-text, comment, cursor, membership, review scope and no-store tests passed. The alternate opt-in mutation creates an unauthorized public announcement. Runtime role enforcement remains incomplete. |
| C · Moderation and concurrency | PASS for exercised cases | Reproduced the candidate replica-set tests for role, policy and suspension before the Community write, stale approvals after edit/expansion/deletion, competing approval and rejection, post restriction versus stale author edit in two Backend processes, comments, notification fan-out, and rollback. HTTP revalidation after the restricting commit returned 404. The suite did not instrument a reader paused across that commit. |
| D · Media containment | PASS for text-only containment | Three independent supplemental cases passed. New attachment fields were rejected on legacy and opt-in writes. Public, member, author, platform and legacy projections withheld the seeded URL. A mocked generic upload returned an unlinked URL which the real post route refused to attach. A restriction and legacy text edit preserved the stored asset and kept the post out of public reads. Candidate tests also replayed comment and notification boundaries. Historical provider authorization stays unverified. |
| E · Regression and compatibility | PASS | Independent Node 26.13.1 build and standalone TypeScript passed with loopback MongoDB 8.2.6. Exact upstream candidate suite passed 186/186 in 22 Backend suites and 152/152 in 9 Contracts suites. Live legacy requests parsed with exact 0.7.0. Supplemental live fixtures parsed Foundation and Lifecycle with installed 0.8.0 and 0.9.0. Eligible nonmember Event attendance and Phase 0 through F1.3 regressions passed. Official clean preflight and diff check passed, and the 0.7.0 shared pins and lockfile remained unchanged. |
| F · Independent decision | **BLOCKED** | Correct the opt-in announcement authorization and return a revised candidate for the focused acceptance rerun. |

[Backend implementation handoff](C:/Users/acami/.codex/worktrees/veci-be-005/monorepo/apps/backend/VECI-BE-005_F1_4_HANDOFF.md) · [Approved Contracts and activation](PH1_CTR_04_APPROVAL_F1_4_ACTIVATION.md) · [Product rules](PRODUCT_RULES.md)

## Product decision coverage

| Decision | Independent result |
| --- | --- |
| D-017 | Legacy and opt-in omissions produce internal visibility. Explicit public selection is supported. |
| D-018 | Eligible managers can set the public creation policy. The versioned settings write guards concurrent permission changes. |
| D-019 | Internal IDs, content and comments remain inaccessible through the tested anonymous, nonmember, pending and banned surfaces. Full media privacy remains unverified. |
| D-020 | Seeded historical posts missing visibility and approval metadata remain internal. |
| D-021 | Author visibility changes and persistent manager restriction passed. An ordinary Member can still assign the restricted announcement type through the alternate edit surface. |
| D-022 | Direct default and configured prior approval passed. |
| D-023 | Eligible Members can create normal public posts by default and lose the permission when it changes. The default does not authorize them to create announcements. |
| D-024 | Community review exemption for eligible managers remains separate from platform moderation. |
| D-025 | Content edits or expansion reset applicable approval and stale reviewers cannot approve the changed revision. |
| D-026 | Earlier approval survives settings activation and disabling prior approval leaves pending decisions pending. |

## Focused correction

In a published Community with direct approval and default publishing permissions, sign in as an ordinary active Member. Create a normal public post on the versioned route. The equivalent opt-in announcement creation and legacy announcement edit return 403. Edit the existing post on the versioned route with a matching expected revision, changed text and an announcement type. The supplemental probe sent `{ expectedRevision: 0, type: "announcement", text: "Announcement" }`. The candidate returned HTTP 200, stored `announcement` at revision 1, and returned `announcement` on the anonymous detail route. Required behavior was HTTP 403 with the previous type and revision preserved.

The approved update schema inherits optional post type. The edit service's TypeScript assertion narrows the compile-time view of the object while forwarding its original runtime properties to the shared mutation helper. The helper applies the type without an independent announcement authorization check. Restore parity with legacy authorization inside the guarded transaction and explicitly handle the supported update fields. Verify denial for ordinary members, permitted type changes for eligible Admins and Owners, and unchanged content, type, revision and public projection after denial. No Contracts version change is required to add the missing Backend role check. [Edit service](C:/Users/acami/.codex/worktrees/veci-be-005/monorepo/apps/backend/src/modules/community/community-publishing.service.ts:230)

## Media dependency and historical exposure

The generic authenticated uploader returns a provider URL without associating it with a Community post. Its existing default Cloudinary delivery is separate from application authorization. Independent unauthenticated GETs against the Cloudinary demo returned HTTP 200 for the original and a resized derivative. This establishes demo behavior only. Veci historical asset delivery types, derivative authorization, cached copies and post-restriction or post-revocation delivery remain unverified. A previously shared public URL can remain usable until the provider or cache enforces a change. The review accessed no private production assets, performed no provider writes and left existing assets intact. [Cloudinary delivery access](https://cloudinary.com/documentation/control_access_to_media)

**Proposed dependency after text acceptance · F1.4-MEDIA — Secure Community Media Delivery.** Integration, Backend and media infrastructure should obtain a verified isolated provider environment before write tests. Inventory and classify existing assets and delivery types. Compare authenticated delivery, token or signed URLs, expiry, revocation, CDN behavior and an authorization-aware Backend proxy. Measure cost and operational complexity and verify client compatibility. Test originals and transforms before and after visibility restriction, membership revocation and account deletion, with explicit media ownership and migration options. Preserve the current containment and require a separate production migration decision. Hold formal activation of this dependency under the assignment's text-acceptance condition.

## F1.5 readiness and next authorized action

F1.5 activation remains gated by the failed F1.4 text acceptance. Community-only discovery can be assessed independently of secure post media once text acceptance closes, provided it uses public Community metadata and Publication/lifecycle gates before pagination, excludes wall posts and media, and preserves legacy filters and discovery unions. PH1-CTR-05 and its list projection still require a separately agreed scope, cursor contract and independent approval before Backend wiring. Global post discovery, mixed-source rollout without approval, and production activation remain outside this decision.

Return the focused authorization correction to the assigned Backend Engineer in `codex/veci-be-005` under `apps/backend/**`. Keep the 0.10.0 artifact and 0.7.0 pins. Submit the revised exact commit with the new regression and full validation, then recheck the failing authorization gate and affected routes. Preserve prior phase acceptance and Event creator authorship scope.

## Evidence

The exact candidate ran before adding supplemental tests in scratch. The supplemental probe run produced 3 passes and 1 failure, with 73 candidate tests skipped by the focused filter. The active Backend worktree was read for official preflight and was left clean. [Backend suite](C:/Users/acami/AppData/Local/Temp/veci-f14-acceptance-95acc58/backend.json) · [Contracts suite](C:/Users/acami/AppData/Local/Temp/veci-f14-acceptance-95acc58/contracts.json) · [Supplemental probes](C:/Users/acami/AppData/Local/Temp/veci-f14-acceptance-95acc58/probes.json) · [Probe source](C:/Users/acami/AppData/Local/Temp/veci-f14-acceptance-95acc58/probe-fragment.ts)
