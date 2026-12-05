# VECI-CTR-001 F1.1 handoff

**Status — READY WITH RESTRICTIONS.** The Contracts candidate is ready for Integration review and isolated fixture use. Production validation of category and geography values depends on approved reference data and policy.

Owner is the Contracts Engineer. The branch is `codex/veci-ctr-001`. The registered scope is `packages/contracts/**`. The approved base is `34ae0e03fa7652fa8d4ea067692ea2672c8f4e2c`.

## Implemented schemas

All symbols below are package root exports with inferred TypeScript types.

| Route relative to `/api/v1` | Request | Success response |
| --- | --- | --- |
| `POST /communities/v2` | `CreateCommunityFoundationRequestSchema` | `OwnerCommunityFoundationResponseSchema` |
| `PATCH /communities/v2/:communityId` | `UpdateCommunityFoundationRequestSchema` | `OwnerCommunityFoundationResponseSchema` |
| `GET /communities/v2/slug/:slug` | Existing slug parameter conventions | `PublicCommunityFoundationResponseSchema` |
| `GET /communities/v2/:communityId/owner` | Existing authenticated owner-read conventions | `OwnerCommunityFoundationResponseSchema` |

`CommunityGeographicScopeSchema` is a strict union on lowercase `kind`.

| Kind | Coverage fields |
| --- | --- |
| `local` | `countryCode`, with the existing `cityId` as anchor |
| `regional` | `countryCode` and opaque `subdivisionCode` |
| `national` | `countryCode` |
| `international` | `countryCodes`, at least two distinct normalized values |

Country inputs accept two ASCII letters and normalize to uppercase. A duplicate after normalization is invalid. The maximum of 676 distinct two-letter strings is a transport bound, with any lower product cap still open. Subdivision and category IDs are bounded opaque strings. The schemas establish syntax and structure. Backend validates canonical dataset membership and persisted anchor/coverage combinations with approved records. Test examples are fixtures. There is no default classification or hierarchy.

Create retains the required `cityId` and `country` anchors. Patch omission retains an existing value, and `null` clears either Foundation field. An omitted scope in responses represents unclassified or suppressed effective coverage. The strict public projection never exposes manager fields. For anchor reconciliation, the manager projection may set `geographyNeedsReconciliation: true` only with effective scope omitted. Backend retains the stored metadata and performs revalidation. Both opt-in projections permit a derived `summary` of at most 160 characters only when a description is available. The write schemas exclude summary, slug, owner, moderation state and other server-owned fields.

## Compatibility and changed files

Existing 0.7.0 schema definitions, exports, request/response shapes, membership/moderation enums and authorization contracts are unchanged. Mount Foundation schemas only on the opt-in routes. Keep all existing response projections strict and free of Foundation keys, even when the stored record has Foundation metadata.

- `packages/contracts/package.json` sets the local minor candidate to `0.8.0`.
- `packages/contracts/src/community/community-foundation.schema.ts` holds the new schemas and inferred types.
- `packages/contracts/src/community/community-foundation.schema.test.ts` includes the compatibility and geography fixtures.
- `packages/contracts/src/index.ts` exposes the opt-in symbols.
- `packages/contracts/VECI-CTR-001_F1_1_HANDOFF.md` is this handoff.

Root and consumer pins and shared lockfiles remain intentionally at 0.7.0 until Integration coordinates adoption. The clean baseline preflight passed at 0.7.0. The proposed candidate version is expected to differ from the still-pinned monorepo workspace metadata. No registry or consumer application changes are part of this candidate.

## Build and verification

- Node `v26.13.1`. Baseline dependencies installed offline with `npm ci --offline --ignore-scripts --no-audit --no-fund` before the package version bump.
- `npm run build --workspace=@ndrs92/contracts` passed ESM and CommonJS builds, including declaration emission.
- `npm test --workspace=@ndrs92/contracts` passed **85 tests across 7 files**, including 30 Foundation cases and all 55 existing schema tests.
- Fresh offline installation of the packed artifact in a disposable consumer passed. External TypeScript `--strict --module NodeNext --target ES2022` compiled both `.mts` and `.cts` imports from the package root. The emitted ESM and CommonJS programs both passed runtime parsing checks. The installed package reported `0.8.0`.

## Local distribution and Backend consumption

| Item | Value |
| --- | --- |
| Package | `@ndrs92/contracts@0.8.0` local candidate |
| Source commit | `df6ef245c348804e34a5ace46f9782e9ed8ac5d1` |
| Artifact | [ndrs92-contracts-0.8.0.tgz](C:/Users/acami/AppData/Local/Temp/veci-ctr-001-f1-1-df6ef245c348/ndrs92-contracts-0.8.0.tgz) |
| SHA-256 | `AB35762E77C12A92EF55D56CA3095D2A63F326B72C5997B1E5DB4FC5296DB265` |

The artifact was produced with `npm pack --workspace=@ndrs92/contracts --pack-destination <scratch-directory> --ignore-scripts --offline` after building the source commit. Verify the SHA-256 before use. From a disposable consumer, run `npm install --offline --ignore-scripts --no-save --no-package-lock <absolute-tarball-path>` with the approved dependency cache. Keep that installation and any dependency edits in scratch until Integration authorizes manifest/lock coordination. No remote package was published.

Once Integration accepts the candidate, Backend should import the named schemas from `@ndrs92/contracts` on the versioned route family, validate merged persisted geography on opt-in updates, and project legacy and Foundation DTOs separately. Keep legacy authorization, quota, moderation, Publication and account-deletion guards. Validate old and new representations against their exact package versions. Do not copy schemas into Backend.

## Remaining decisions and integration review

- Product and reference-data owners must approve category taxonomy, canonical city/country/subdivision mappings, any lower international country limit, and any future worldwide or anchor-free representation. Fixture values are for isolated validation.
- Integration should ratify route mounting and the mixed-version reconciliation rule, review the candidate and checksum, and coordinate shared pins/locks in its own scope. Run Backend integration coverage for authorization, publication eligibility, legacy DTOs and cross-field data validation. Coordinate actual Web, Mobile and Admin fixture checks before those consumers opt in.
- Production rollout and publication require separate authorization.
