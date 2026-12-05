# VECI repository consolidation and production readiness

## Final candidate from PR #86

The canonical workspace now uses `codex/final-monorepo-integration` from `origin/main` at `4a2faaca7eb87e52deb6c66e96680da796f3ee8d`. The branch adds local fixture and preview tooling to the already consolidated application source. [Current development instructions](../DEVELOPMENT.md)

### Integration inventory

| Source or pending change | Classification | Treatment |
| --- | --- | --- |
| Phase 0, Backend F1.1–F1.3, P7 and geography | Already integrated | Adopted through the accepted Backend import and subsequent release fixes. Preserve the original refs for provenance. |
| Contracts 0.7.0 candidate, F1.1 and F1.3 | Superseded as distribution candidates | Integrated Contracts 0.11.1 owns the canonical schemas. Retain the historical strict-parser and compatibility evidence. |
| PH1-CTR-05 and P7 | Already integrated | The canonical workspace builds and consumes 0.11.1 from source. |
| PH1-CTR-04, VECI-BE-005 and F1.4 media | Excluded from release | Independent security acceptance remains pending. Hold the publishing runtime, visibility transitions, and media rollout. Preserve legacy wall behavior and the restricted media policy. |
| Mobile Discover and session correction | Already integrated | Native Android replay remains blocked when ADB reports the emulator unauthorized. Keep iOS device acceptance separate. |
| Web and Admin legacy histories | Already integrated | Source trees and histories entered through `f9131cc` and `4508d62`. Keep source repositories and remote branches recoverable. |
| Preview gateway, dedicated build output, fixture scripts, Admin monorepo build config | Integration candidate | Local tooling and hosted build configuration. The preview setting stays off for hosted production builds. |
| Generated Next agent instructions, pending governance edits and historical handoffs | Preserved separately | Retain existing local edits. Include only the consolidation registration and directly applicable documentation in the release changes. |
| Inactive Vite Landing scaffold | Superseded for production | The canonical Landing is `apps/web`. Retirement requires separate approval. |

No stashes were present. The fresh status audit found 17 registered monorepo worktrees, including the canonical checkout. All noncanonical checkouts had an empty Git status except the two detached Phase 0 review worktrees. Phase 0.1 contains `PHASE_0_INTEGRATION_REVIEW.md`. Phase 0.3 contains `COMMUNITIES_PHASE_1_TECHNICAL_DESIGN.md` and `PHASE_03_INTEGRATION_REVIEW.md`. The monorepo bundle verified with complete history. Existing named branch refs and previously captured detached-worktree backups preserve recoverability. Removal still requires path-specific destructive-operation approval. The older 18-worktree count below is historical.

### Production state and rollout

The Render startup hotfix and database index initialization are already live. The database operator reported one change to `discoverMetadata` for Community `6b05f0db5c021b3ba699121b`, no unrelated changes and zero stale rows. Independent public probes verified readiness, current P7 browse, name search and canonical Cologne city filtering, plus valid empty category and scope results. Legacy discovery, detail and public client reads still worked. The local P7 production preview was browser-verified in English, Spanish and German with writes blocked. The live Render SHA still requires the authenticated Deploys record.

| Surface | Candidate and deployment decision |
| --- | --- |
| Backend and Atlas | Preserve the existing Render service and Atlas database. The candidate introduces no Backend runtime change, index or migration. A Backend redeployment is unnecessary for the local tooling. Confirm automatic deployment rules before merge. |
| Landing | Validate the existing Vercel project against the monorepo root install and Web build. Leave the local preview flag unset for the hosted build. Verify the production alias, current Node version, callback URLs and CORS before cutover. Roll back by restoring the prior ready deployment alias. |
| Admin | Validate the same monorepo install and Admin build from the existing Admin project. Verify login, callback and moderation routing in its preview. Preserve the prior ready deployment for alias rollback. |
| Mobile | Preserve the application identity, runtime and channel. Record the current store and OTA baselines and complete authorized native replay before any new release. Keep the prior compatible store build or update available. |

No provider settings or production data were changed during this consolidation. Current authenticated provider revision and deployment-trigger inspection remain separate from public HTTP verification.

### Candidate functional readiness

| Area | Result | Verified scope and remaining gate |
| --- | --- | --- |
| Authentication and permissions | PASS / BLOCKED | All seven local password logins and platform moderation permission boundaries passed. Password and account regressions have automated Backend coverage. External email and Google, full registration and logout replay, and profile and account deletion UI acceptance remain open. |
| Events | PASS / BLOCKED | Local public list and detail served the seeded Community-organized Event. Discovery and organizer authorization suites passed. Full UI creation, editing, attendance, moderation, deletion and provider image replay remain open. |
| Businesses | PASS / BLOCKED | Local detail and pending moderation queue passed, with Backend persistence, following and HTTP regression suites passing. Hosted image and complete create, edit and approve/reject UI replay remain open. |
| Freelancers | PASS / BLOCKED | Public detail and the Backend Freelancer HTTP end-to-end suite passed. Complete client edit and hosted image replay remain open. |
| Communities | PASS / BLOCKED | Local P7 traversed three pages with no duplicates and returned positive category, city and scope filters. Join/leave persisted, nonmembers were denied the legacy wall, and the F1.4 public route remained absent. Automated membership and lifecycle suites passed. Full ownership, recovery and moderator UI replay remains open. |
| F1.4 publishing and media | EXCLUDED FROM RELEASE | Hold the unaccepted publishing runtime and new media capability. |
| Admin | PASS / BLOCKED | Login page and authenticated queue reads passed. Regular users received 403 for moderation endpoints. Full dashboard and approve/reject UI replay remain open. |
| Cross-platform | PASS / BLOCKED | English, Spanish and German Web routes, narrow viewport keyboard tab activation and native Metro startup passed. Screen-reader and native Android/iOS device acceptance remain open. |

Local regression counts were 230 Contracts, five design-token, 199 Backend, 46 Mobile, 138 Landing, 15 Admin and two preview gateway tests. The closest earlier production baseline used the same lockfile. The current `npm audit --omit=dev` reported 42 dependency findings, including 13 high and three critical findings. The critical package paths include Mongoose, `proxy-addr` and `cross-spawn`. Treat dependency remediation and runtime reachability review as release gates. No advisory was suppressed and no forced upgrade was performed.

The canonical local integration worktree is `C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo` on `codex/veci-agent-infrastructure`. New feature work is paused. This report tracks consolidation and release evidence. No provider settings, deployments, production databases or retirement targets have been changed.

## C0 inventory and recoverability

The inventory covers three Git repositories and 21 registered worktrees. The three source remote URLs, captured refs and worktree paths, status inventory, verified Git bundles and local documentation patches are in the [preservation checkpoint](C:/Users/acami/Desktop/VECI/veci-consolidation-checkpoint). The canonical checkout already contained uncommitted engineering documents. Those changes remain separate from application integration commits. The detached Phase 0 review worktrees contain untracked review notes and are held for preservation. Ignored environment files stay with their respective checkouts.

| Repository | Original local primary | Local origin/main evidence | Production evidence |
| --- | --- | --- | --- |
| Canonical monorepo | `e5c4c9e` on Integration | `6da191e` | GitHub Deployments returned zero records. The tracked Render API host and Expo profile configuration do not identify a live commit. Obtain actual Render revision, Expo build/update commit, runtime and channel from their owners. |
| Landing | `4ffd234` on the source Integration line, Web candidate on its existing worktree | `c737fde` | GitHub production-environment deployment 8227434793 succeeded for `c737fde4f274969e26ccfe630ec09657b8ec2613`. Confirm current Vercel alias routing before cutover. [Deployment status](https://api.github.com/repos/NRDS92/Veci-web-app/deployments/8227434793/statuses) |
| Admin | `deb1ba1` on the source Integration line | `6936600` | GitHub Deployments returned zero records. Obtain actual Vercel deployment commit and alias from the Admin project. |

Each bundle was verified in its source repository. Recover in a new location using `git clone <repository>.bundle <recovery-directory>`, then restore the required recorded ref. Inspect and apply the staged and unstaged patches in order and restore the separately copied untracked review files as needed. Keep copied bundles outside project build and deployment inputs.

## C1–C3 source integration

| Surface | Source | Local integration | Treatment |
| --- | --- | --- | --- |
| Backend | `dbd0099f9153f090f7b0168fd14e625051c11dfb` | `4d7e515` | Exact accepted tree under `apps/backend`. Source ancestry includes `34ae0e0`, `f4eb6ca`, `707286e`, `9bff66e`, `94fd483`, and `8c7d1fe`. |
| Contracts | `657e1544139e93154f6dddf7ad025623bb22ccfd` | `c714464` | Exact 0.11.1 package source with ESM and CommonJS workspace builds. Prior Contracts candidates remain recoverable in the monorepo bundle. |
| Mobile | `c4ba88f768c3b871e6141ad7dcce191298d07bce` | `28e1632` | Exact corrected app and approved font assets. Includes Discover `1529193`, DS-002 and reusable Mobile primitives. Integrated Android replay remains a separate gate. |
| Web | `9f42c7093689aac9a8f4a2f26749d58b2600a6ed` | `f9131cc` | Imported the exact tree under `apps/web`. The source history remains a parent in the canonical graph. Preserves VM-01, VM-02, fonts, F1.5 and showcase isolation. |
| Admin | `deb1ba15bf5668077e7aaa1f717bbf38d9da65f7` | `4508d62` | Imported the exact tree under `apps/admin` with its source history as a parent. Preserves the existing visual and moderation implementation. |
| Design tokens | `deb2a45` | Already on Integration | Single `@veci/design-tokens@1.0.0` source. Both clients use the workspace adapters. Retained vendor archives are historical artifacts. |
| F1.4 | `fecfdee497f71fc4a92290bae8faa000c8782d22`, including `dd196edd` | Held in existing branch and backup | Independent security reacceptance remains pending. F1.5 does not depend on these runtime changes. Media restrictions carry forward. |

The old `apps/landing` Vite scaffold is outside the active npm workspace and deployment plan. Its source is retained because parity and retirement have not been approved. The canonical Next app is `apps/web`. Scope review still applies to other local feature and review refs listed in the preservation checkpoint.

The shared workspace and isolated tooling are in `51c7401`. The combined smoke identified the Event organizer eligibility issue corrected in `2b3503a`.

## C4 local development

Use Node 26 and npm 11 from the canonical checkout. Run `npm ci`, then `npm run dev` to build the shared packages and launch Backend, Web, Admin and Metro. Use `npm run dev:backend`, `npm run dev:web`, `npm run dev:admin` or `npm run dev:mobile` for individual services. Client-only commands expect the local Backend to be running. Do not copy production credentials into the workspace.

| Local service | Address |
| --- | --- |
| Backend, disposable MongoDB replica set | `http://127.0.0.1:5000/api/v1` |
| Web | `http://127.0.0.1:3000` |
| Admin | `http://127.0.0.1:3001` |
| Metro | `http://127.0.0.1:8081` |

For a port collision, set `VECI_LOCAL_API_PORT` to the same unused port in all launched terminals. On Android use ADB reverse for the API port and Metro port. The Backend launcher creates a fresh local database, seeds three Communities and one Event, and blocks outbound HTTP and HTTPS provider calls after MongoDB starts. The first run may download the MongoDB test binary. Test login fixtures use `member@example.test` and `admin@example.test` with `LocalFixtureOnly123!`. Fixture data is disposable. Local upload, external sign-in, and email delivery are out of scope for this runner.

Run `npm run test:all`, `npm run check:types`, `npm run check:lint`, and `npm run build:all`. Provider-specific builds are `npm run build` for Backend, `npm run build:web`, `npm run build:admin`, and `npm run build:android`. The root owns the active npm lock and CI. Each app keeps its runtime React version. React declarations are aligned across TypeScript consumers.

The root startup check brought the isolated Backend, Web, Admin and offline Metro to readiness. The Next apps disable automatic instruction-file generation to preserve their existing `AGENTS.md` files. [Startup log](C:/Users/acami/Desktop/VECI/veci-consolidation-checkpoint/root-dev.out)

## C5 integrated evidence

The installed workspace passed 230 Contracts, five design-token, 196 Backend, 46 Mobile, 138 Web and 15 Admin tests. Standalone TypeScript passed for all four apps, with Next type generation for Web and Admin. Lint passed with zero errors and 43 Mobile, 68 Web and five Admin warnings. Backend, Web and Admin production builds and the Android export passed. The root lockfile passed offline `npm ci --dry-run` against the installed workspace. A fresh install on a separate machine and the hosted CI run remain unverified.

The combined smoke used compiled Backend, Web and Admin against the same disposable MongoDB. P7 content negotiation and literal prefix search returned the expected Community. Fixture sign-in succeeded. The Web Communities tab supported keyboard activation at 390px, without horizontal overflow, and opened anonymous public detail. The Admin login page rendered. The production showcase route and both formerly exposed assets returned HTTP 404. The first run exposed an Event organizer eligibility mismatch. The public listing now recognizes the current uppercase approved moderation value and preserves existing lowercase records. A dedicated regression also exercises the pending organizer case. [Integrated smoke evidence](C:/Users/acami/Desktop/VECI/veci-consolidation-checkpoint/integrated-smoke.json)

The corrected Mobile native Android replay, including valid and expired sessions, membership permissions and stale responses, remains open. ADB reports emulator `emulator-5554` as unauthorized. The iOS and spoken screen-reader checks, provider smoke tests and current provider revisions remain outstanding. Combined release acceptance remains open. [Local evidence and logs](C:/Users/acami/Desktop/VECI/veci-consolidation-checkpoint)

## C6 controlled deployment and rollback

1. Obtain current Render, Vercel and Expo production revisions and record provider build settings, rollback artifacts, and approval. Rehearse on isolated staging with explicit environment values. Expo staging uses its own preview environment value and must never target the production API.
2. Keep independent deployments from the canonical repository. Render retains the root Backend build and start commands. Vercel uses distinct Web and Admin projects targeting their workspace builds and including shared workspace files. Expo builds from `apps/mobile` with workspace dependencies and an explicit API URL. Existing production settings stay in use until a cutover is approved.
3. Before enabling P7 on any shared database, verify Mongo compatibility, backup and restore, Publication uniqueness, required indexes and query plans. Drain older writers, rehearse the bounded reconciliation dry run, apply and rollback in isolation, and verify 503 behavior during incomplete reconciliation. Approve and stage any production data operation separately.
4. Keep default JSON compatibility while deploying the Backend before new P7 clients. Run approved read-only smoke tests for public detail, legacy feeds, locale paths, auth boundaries and the showcase 404. Verification of media delivery and external provider integrations requires the corresponding release gate.
5. On rollback, withdraw the new client/revert the provider alias before withdrawing P7 if clients still depend on it. Revert to pinned prior provider artifacts, observe health and error rates, and use the accepted reconciliation rollback only under approved database procedures. Restore from backup if controlled rollback cannot preserve data. Never replay a destructive database command from these local development instructions.

## C7 retirement candidates

Retire nothing until integrated acceptance and owner approval. After validation, candidates include consumed Backend, geography and Contracts task checkouts and the imported source Web and Admin repositories. Keep the canonical integration checkout as the primary worktree. Hold the F1.4 checkout, detached reviews, active UX worktrees and the inactive Landing scaffold until their evidence and outstanding work are accounted for. Keep backups after any approved retirement.
