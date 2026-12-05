# VECI-BE-002 F1.1 Backend handoff

**Status — READY WITH RESTRICTIONS.** Foundation identity and geographic scope are implemented and verified in the isolated Backend assembly. Authoritative taxonomy and geography data, shared dependency pin coordination and production rollout remain gated.

- Workstream `codex/veci-be-002`, approved Phase 0 base `34ae0e03fa7652fa8d4ea067692ea2672c8f4e2c`, registered write scope `apps/backend/**`. The branch was clean at the approved base when inspected. There were no Stage A changes in the assigned worktree.
- Reviewed candidate `@ndrs92/contracts@0.8.0`, source `df6ef245c348804e34a5ace46f9782e9ed8ac5d1` and review tip `71b8b7b2b4a39c754e5cad8d0b91e8651ee2e5fc`. The supplied [archive](C:/Users/acami/AppData/Local/Temp/veci-ctr-001-f1-1-df6ef245c348/ndrs92-contracts-0.8.0.tgz) matched SHA-256 `AB35762E77C12A92EF55D56CA3095D2A63F326B72C5997B1E5DB4FC5296DB265`.
- Integration dependency `PH1-CTR-01` supplied canonical schema exports. Workspace pins and shared locks remain at 0.7.0. Integration owns adoption of the reviewed package in shared manifests, lockfiles, CI and a joint source checkout. [Approval record](<C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo/docs/engineering/F1_1_CONTRACTS_APPROVAL.md>)

## API and implementation

| Route under `/api/v1` | Behavior |
| --- | --- |
| `POST /communities/v2` | Active authenticated user, existing owner quota and atomic owner membership creation. Returns the canonical owner envelope with 201. Community starts pending platform approval. |
| `PATCH /communities/v2/:communityId` | Active Owner/Admin of that Community, including existing draft handling. Returns the canonical owner envelope with 200. Geography validates against the merged anchor. |
| `GET /communities/v2/:communityId/owner` | Existing Manager authorization and active-state check. Returns the owner envelope and any applicable reconciliation flag. |
| `GET /communities/v2/slug/:slug` | Anonymous access for published, approved and active Communities, using the existing canonical Publication slug. No-store, with an explicit public projection. |

Illustrative fixture create body:

```json
{"name":"City Readers","cityId":"berlin","country":"Germany","membershipPolicy":"open","description":"An independent reading group.","geographicScope":{"kind":"national","countryCode":"DE"}}
```

The opt-in response wraps the appropriate DTO in `{ "success": true, "data": ... }`. The optional summary is derived from the description and capped at 160 characters. Existing names, slug behavior, media, contact fields and identity limits are reused. Existing endpoints, including resolver, my-list, Discover and Admin, retain the legacy DTO. No hierarchy or Event, User or membership changes are introduced.

In an opt-in patch, omission preserves fields and explicit `null` clears `geographicScope` or `categoryId`. A non-null scope replaces the complete scope object. Legacy anchor edits leave stored scope intact. If the merged anchor invalidates stored scope, effective scope is omitted from both Foundation projections. Only the manager response includes `geographyNeedsReconciliation: true`. Managers can repair or explicitly clear scope through the opt-in patch.

## Persistence, validation and security

The Community document gains optional `geographicScope` and `categoryId`. There is no default, backfill, new index or change to legacy city/country storage. The existing summary source remains the full description. Foundation writes require a composition-supplied `CommunityFoundationReferenceData` via `app.locals.communityFoundationReferenceData`. The shipped application configures no fixture or authoritative provider. Non-null metadata needing verification fails closed with `503 COMMUNITY_REFERENCE_DATA_UNAVAILABLE` without it. With an injected source, the service rejects unsupported scope/anchor or category combinations with `400 INVALID_COMMUNITY_GEOGRAPHY` or `400 INVALID_COMMUNITY_CATEGORY`. Metadata-free writes and explicit clears remain available.

The canonical contract handles transport shape, normalization, strict keys and duplicate countries. Backend checks country support, anchor country, regional subdivision equality and international coverage against the injected data. Fixture records appear only in the HTTP tests. No taxonomy, canonical geography collection or provider is declared by this batch.

Foundation patch writes coordinate the active account and manager membership within the same transaction as the Community write. The existing Community row write provides contention with competing edits and lifecycle updates. Phase 0 organizer checks and active nonmember attendance remain separate. Existing authorization, rate-limit, membership, notification and account deletion pathways remain in force.

A future rollout needs an approved provider, an inventory of ambiguous anchors, and the Phase 0.3 authorized production checks. No speculative migration is needed. Rollback can disable the opt-in route family while leaving optional metadata stored and preserving legacy readers.

## Validation

| Check | Result |
| --- | --- |
| Runtime | Node `v26.13.1`, cached MongoDB `8.2.6`, disposable loopback MongoMemory replica sets and synthetic credentials. |
| Baseline dependencies | `npm ci --offline --ignore-scripts --no-audit --no-fund` ran in the disposable assembly at the approved baseline. The built 0.7.0 parser was saved separately for legacy assertions. |
| Candidate build and provenance | Used the approved artifact and exact reviewed Contracts source in the disposable assembly. `npm run build` passed. Every compiled Contracts distribution file in the approved tarball matched the build. |
| TypeScript | `node node_modules/typescript/bin/tsc --noEmit` passed. |
| All Backend tests | `node node_modules/jest/bin/jest.js --silent --runInBand apps/backend` passed **144 tests across 22 suites**, with `VECI_F11_LEGACY_CONTRACTS` pointing to the actual 0.7.0 parser. |
| Contracts | `npm test --workspace=@ndrs92/contracts` passed **85 tests across 7 files**. |
| Git and preflight | `git diff --check 34ae0e0 HEAD` and clean registered scope and loopback preflight at the unchanged 0.7.0 workspace pins. |

The F1.1 replica-set suite exercises old create/patch/list/detail with the actual retained 0.7.0 parser, both versions after enrichment, all four scope forms, malformed and unsupported coverage, absence and explicit clears, manager authorization, concurrent disjoint patches, suspension and restore, and mixed-version anchor reconciliation. The original full Backend suite provides Phase 0 regression coverage.

## Modified files and commits

All changes are under `apps/backend/**`.

- `src/modules/community/community-foundation.service.ts` adds write and read behavior, injected reference validation and projections.
- `src/modules/community/community.models.ts` adds optional storage with canonical scope validation.
- `src/modules/community/community.service.ts` shares existing record creation, patch application, manager lookup and published lookup.
- `src/modules/community/community.controller.ts` and `community.routes.ts` mount the isolated contract representation.
- `src/modules/community/community.e2e.test.ts` adds isolated HTTP fixtures and regressions.
- `VECI-BE-002_F1_1_HANDOFF.md` records this handoff.

Implementation and tests are in `be0302d54da4339fcf28f0719bbbe163ad24f07a`.

## Integration and consumer requirements

- Integration supplies the approved candidate in a disposable joint assembly and owns shared dependency wiring. An ordinary root build from the Backend-only branch still resolves the checked-in 0.7.0 workspace source until that coordination lands. Backend changes do not reproduce the shared DTOs locally.
- Web, Mobile and Admin may continue legacy 0.7.0 reads and writes independently. Opt-in consumers must parse the versioned success envelope from 0.8.0, respect omitted fields and the manager-only flag, and understand explicit-null clearing plus the reference-data failure. No separate Admin Foundation route or client presentation changes are included. Keep the existing Web Event authentication and counter release gates.
- Product and reference-data owners must approve category taxonomy, canonical location data and a production availability plan before affected metadata is enabled. Production index assessment, rehearsal and rollout remain subject to Phase 0.3 gates.
