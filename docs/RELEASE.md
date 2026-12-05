# Release and deployment

## Monorepo CI

.github/workflows/ci.yml triggers for pushes on main and configured feature/fix/Codex branches, and PRs targeting main. It runs root npm ci, Contracts build/tests, root build/Jest, Mobile tests/type-check/lint and Android export. CI does not publish Contracts or deploy Backend.

## Backend

The source build/start path is root npm run build and npm start. The server connects to MongoDB before listening. No checked-in Render manifest proves the current service branch, commands, database, automatic deploy setting or live commit. Verify those values in the provider before release. Use only an approved commit and isolated staging data for write validation.

## Mobile

EAS profiles live in apps/mobile/eas.json. Development, staging and production are declared. The checked-in staging and production profiles currently name the same Render API host. Therefore the profile does not establish isolated staging. Confirm effective EAS variables and an isolated API/database before write tests or release builds.

## Other clients

Landing and Admin have separate repositories, CI workflows and provider settings. Their build checks do not imply a shared deployment policy. See their README and docs/RELEASE.md.

## Controlled sequence

1. Branch from current origin/main; keep changes focused.
2. Run local checks and review the full diff.
3. Open a PR and require the repository CI.
4. Merge only after review/approval.
5. Verify the built commit in provider preview/staging.
6. Test read flows and isolated write flows.
7. Obtain explicit approval for production promotion through the configured provider.
8. Verify the live commit and health/read-only behavior.
9. Keep a provider-supported rollback path and check database/index compatibility before rollback.

A merged PR is not evidence that the public service runs that commit. Provider settings and current deployment state need independent verification.
## Backend production release gate

The release preserves the existing Render service and database. Use the monorepo root, Node 26, `npm ci && npm run build` and `npm start`. Preserve the API URL, MongoDB URI, deployment credentials, OAuth, email and Cloudinary configuration. Verify the effective HTTPS `LANDING_BASE_URL` required at startup, the current live commit and prior deploy ID in Render. The repository CI is validation-only. Keep Render previews and automatic deployment out of the release PR, and leave the existing Vercel and Expo deployment workflows unchanged.

| Area | Release treatment |
| --- | --- |
| Phase 0 integrity, F1.1 Foundation, F1.2 membership, F1.3 lifecycle and legacy Events, Business, Freelancer, User and authentication | Included with independent functional and regression evidence. Production data and installed-client gates still apply. |
| F1.5, geographic reference validation, Contracts 0.11.1 and Community-organized Event discovery | Included. P7 browse and normalized search require the indexed metadata rollout below. Historical geography remains unverified where approved canonical references are absent. |
| Required Community indexes | Corrected startup to await the indexes used by P7 search before binding HTTP. Duplicate Community keys now appear in the existing read-only index audit. |
| F1.4 publishing, moderation workflow and media rollout | Excluded from the Backend runtime. Strict legacy routes stay in place. The pending schemas in the shared package do not activate any route. |

Before owner approval, record the live Render deploy ID, the repository branch and configuration, MongoDB server topology and transaction support, verified backup and point-in-time restore or an equivalent recoverable snapshot. Obtain a read-only assessment of duplicates and malformed keys for required indexes, Publication uniqueness and eligibility, member and attendance counters, and owner references. The checked-in `audit-required-indexes.js` CLI intentionally accepts only a local snapshot with a loopback URI. Run it against an approved snapshot or have the database owner execute equivalent read-only checks through the existing access path. Do not copy production credentials to this workspace. Resolve duplicate groups and counter drift through separately approved remediation. Provision the required indexes before bringing up the new candidate on live data, especially `community_discover_prefix` and the Publication lookup index.

Rehearse normalized Discover reconciliation on isolated fixtures or an approved sanitized snapshot. The compiled `dist/scripts/reconcile-community-discover.js` defaults to dry run and accepts `--limit=1..500` and an ObjectId `--after` cursor. Review a dry run to exhaustion, prebuild indexes, stop older incompatible writers, then use bounded `--apply` batches only with explicit production approval. Record separate progress and rerun from the start until stale eligible rows are zero. The procedure updates derived metadata only. It preserves canonical city fields, membership, owners and Publication. Keep normalized searches gated until readiness and verify the accepted P7 media type and legacy JSON against the same deployed revision.

Keep the exact previous Render deploy artifact ready. On rollback stop enabling new P7 clients first, revert to the verified prior deploy, and assess metadata freshness before resuming the rollout. Additive indexes and metadata can remain only if the previous release tolerates them. Treat data repair, restore, index removal and any production mutations as separate operations. Android replay and worktree retirement are outside this Backend gate.

Local release validation passed 196 Backend tests, 230 Contracts tests, the exact 0.7.0 parser and bounded reconciliation checks, and compiled production startup with legacy JSON and negotiated P7 search. Live production P7 currently returns 401. The local preview can opt in temporarily with VECI_PREVIEW_ENABLE_P7=1 after rollout. It falls back to the legacy directory if its unauthenticated browse and search probes fail.
