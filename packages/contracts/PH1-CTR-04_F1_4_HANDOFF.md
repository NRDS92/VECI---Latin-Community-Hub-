# PH1-CTR-04 F1.4 Contracts candidate

`@ndrs92/contracts@0.10.0` adds opt-in Community publishing transport for D-017 through D-026. The approved parent is `b0bf066b222d79dcc73e859030fc543c094480a7`. The branch is `codex/veci-ctr-004`, with writes scoped to `packages/contracts/**`. VECI-BE-005 requires independent approval of the exact candidate artifact.

## Proposed versioned Backend wiring

Paths are relative to `/api/v1`. Reuse existing ID, authentication, rate limit, and cursor conventions. These paths are proposed for isolated Backend wiring.

| Surface | Proposed route | Request | Success |
| --- | --- | --- | --- |
| Community publishing config | GET, PATCH `/communities/v2/:communityId/publishing` | `UpdateCommunityPublishingConfigRequestSchema` on PATCH | `CommunityPublishingConfigResponseSchema` |
| Public reads | GET `/communities/v2/slug/:slug/posts` and `/posts/:postId` under that slug | Query or path IDs | `PublicCommunityPublishingPostsResponseSchema`, `PublicCommunityPublishingPostResponseSchema` |
| Active-member reads | GET `/communities/v2/:communityId/posts` and `/posts/:postId` under that Community | Query or path IDs | `MemberCommunityPublishingPostsResponseSchema`, `MemberCommunityPublishingPostResponseSchema` |
| Author creation and edits | POST `/communities/v2/:communityId/posts`, PATCH `/communities/v2/:communityId/posts/:postId` | `CreateCommunityPublishingPostRequestSchema`, `UpdateCommunityPublishingPostRequestSchema` | `AuthorizedCommunityPublishingPostResponseSchema` |
| Author visibility | PATCH `/communities/v2/:communityId/posts/:postId/visibility` | `ChangeCommunityPostVisibilityRequestSchema` | `AuthorizedCommunityPublishingPostResponseSchema` |
| Manager restriction | POST `/communities/v2/:communityId/posts/:postId/restrict-visibility` | `RestrictCommunityPostVisibilityRequestSchema` | `AuthorizedCommunityPublishingPostResponseSchema` |
| Review and moderation reads | GET `/communities/v2/:communityId/publishing/review` and `/review/:postId` under publishing | Query or path IDs | `AuthorizedCommunityPublishingPostsResponseSchema`, `AuthorizedCommunityPublishingPostResponseSchema` |
| Community approval | POST `/communities/v2/:communityId/posts/:postId/review` | `ReviewCommunityPublishingPostRequestSchema` | `AuthorizedCommunityPublishingPostResponseSchema` |
| Scoped moderation | Versioned post moderation action mounted with existing moderation authorization | `ModerateCommunityPublishingPostRequestSchema` | `AuthorizedCommunityPublishingPostResponseSchema` |

Use the authorized detail projection for an author's own non-member-feed content only after verifying ownership of that post. Reviewer read scope and actions follow Backend authorization, with Community review and platform moderation remaining independent. Bind IDs to the path Community, derive actor identity from authentication, and use the persisted revision as an optimistic concurrency guard. Send HTTP 409 with `CommunityPublishingConflictResponseSchema` for lifecycle-incompatible or stale revisions. Conflict messages must exclude private content and identifiers.

## Configuration and transition semantics

| Decision | Transport and required Backend behavior |
| --- | --- |
| D-017, D-020 | Create defaults to `internal`. Materialize historical missing visibility as `internal` before projecting any opt-in view. Public projection requires the explicit public literal. |
| D-018, D-023 | Default `publicPublishingPermission` is `active_members`. The alternative is `admins_and_owners`. Eligible Community Admins and Owners may change the configuration. Validate active account, role and membership at each applicable write. |
| D-021 | Authors can request a visibility change subject to permission. Manager restriction makes visibility internal and sets the restriction. The strict manager command only carries a revision. The author command cannot override the restriction and the manager command provides no promotion capability. |
| D-022, D-024 | Default `approvalPolicy` is `direct`. Use `not_required` for a direct submission, including the eligible manager exemption under `prior_approval`. That exemption affects Community review alone. Enforce platform moderation, account and lifecycle rules separately. |
| D-025 | Treat content edits and visibility expansion as a new publication revision. When review applies, mark the new revision pending and withhold the changed content from public reads. A pure reduction applies immediately and can retain the previously approved publication revision. In a combined content edit and visibility reduction, apply the reduction and evaluate the edit for review. |
| D-026 | Policy changes are separate from post transitions. Enabling prior approval leaves existing decisions in place and applies prospectively to new submissions and applicable subsequent changes. Disabling it leaves pending decisions pending. |

`revision` guards write concurrency and advances when the record changes. `publicationRevision` identifies the content and expansion being reviewed. An approved authorized projection must carry the same `approvedPublicationRevision`. Backend must accept a decision only for the pending revision named by the request precondition. Treat visibility, Community approval, and moderation as separate dimensions. The authorized projection forbids effective public visibility for pending, rejected, hidden, removed, internally selected or restricted content. The separate active-member projection is for admitted, active content with direct or current approved status. Authors and permitted reviewers may see separate authorized views of pending, rejected or moderated records subject to service policy.

## Projection and compatibility rules

- Authorize every list and detail query before mapping. Require explicit public visibility, eligible current approval and moderation, and an operational published Community for anonymous reads. Exclude ineligible records before pagination or cursor calculation. Apply withdrawal to caches, preview and derived paths when visibility tightens or moderation changes.
- Build the public allowlist from the eligible post. It contains the post and Community IDs, post type, eligible text and images, creation time, and the explicit public visibility literal. It excludes author identity, update and review metadata, reasons, restriction and lifecycle details, and comments. Keep private projections on authenticated routes and private caches. Comments follow the parent's access rules. Existing member social operations still require active membership.
- Keep existing 0.7.0 wall requests and responses strict. Keep lifecycle and Foundation transports on their current opt-in routes. All pre-existing package schemas and named exports remain available. No status, role or notification enums from 0.7.0, 0.8.0 or 0.9.0 are widened.

## Local consumption and validation

Integration verifies the candidate checksum and approves the exact source and artifact before activating VECI-BE-005. For a Backend assembly, use the accepted Backend base `9bff66e1b9f4af6cb386a4ea2b661f0e922192ed`. Install locked 0.7.0 dependencies in scratch with `npm ci --offline --ignore-scripts --no-audit --no-fund`. Verify SHA-256 and extract the approved artifact in that assembly with `tar -xf <approved-tarball> --strip-components=1 -C packages/contracts`. Use the scratch root TypeScript and Jest binaries directly to avoid rebuilding Contracts from the old source. For a fresh standalone consumer install the tarball with `npm install --offline --ignore-scripts --no-save --no-package-lock <approved-tarball>`. Shared root and Mobile dependency pins and lockfiles remain at 0.7.0. Web, Mobile and Admin adopt the opt-in routes after their own reviewed wiring.

Validation ran on Node 26.13.1. The workspace ESM, CommonJS and declaration build passed. Contracts Vitest passed **152 tests across 9 suites**, including all 119 baseline tests and 33 F1.4 cases. Fresh offline ESM and CommonJS consumers compiled under strict TypeScript NodeNext and executed successfully. Separate 0.7.0, checksum-verified 0.8.0 and checksum-verified 0.9.0 installs passed all eight cross-version fixture groups. All prior named runtime and type exports are present, and 97 baseline distribution files outside the entry points are byte-identical. The accepted Backend base type-checked and passed **170 tests across 22 suites** with isolated MongoDB 8.2.6. Mobile type-checked and passed **35 tests across 9 suites**. Web and Admin route adoption is separate.

Tarball is [ndrs92-contracts-0.10.0.tgz](C:/Users/acami/AppData/Local/Temp/veci-ctr-004-f14/candidate/ndrs92-contracts-0.10.0.tgz) with SHA-256 `09D0C2E924EC790E33E2DC949320CE504AF241CCA209A237495876FB49889F66`. The 110 packed files comprise 55 CommonJS files, 54 ESM files, and the package manifest. The entry points expose 131 runtime exports and 118 type exports, including 24 and 26 additions respectively. [Pack list](C:/Users/acami/AppData/Local/Temp/veci-ctr-004-f14/candidate/pack-list.txt) · [Export inventory](C:/Users/acami/AppData/Local/Temp/veci-ctr-004-f14/candidate/export-inventory.json) · [Contracts report](C:/Users/acami/AppData/Local/Temp/veci-ctr-004-f14/candidate/contracts-tests.json) · [Backend report](C:/Users/acami/AppData/Local/Temp/veci-ctr-004-f14/candidate/backend-tests.json) · [Mobile report](C:/Users/acami/AppData/Local/Temp/veci-ctr-004-f14/candidate/mobile-tests.json)
