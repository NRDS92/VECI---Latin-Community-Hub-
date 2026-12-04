# VECI-BE-006 Discover performance and compatibility correction

The correction follows reviewed Backend `afc6a917fa63483108536959617a29e5897d4516` on `codex/veci-be-006`. It uses the approved Contracts 0.11.0 artifact at `c4e6653428574d6b6dd53309bf7d0198e36f6715`, SHA-256 `2429cde8423d957ca3463639b96a993774ffa778dee127714588193070b87cac`. The accepted geographic checkpoint remains `94fd4839eb0a1fd9dbd1f14a242fec16238ba0be` pending independent acceptance of this correction.

## Stored metadata and indexes

Legacy and Foundation profile writes and creation share the Community save hook. It computes optional internal `discoverMetadata` from the approved name normalization and the reviewed Foundation mappings. Updating the name, stored city/country or scope recomputes the fields in the same write. Unresolved anchor keys and unreconciled scope kinds are omitted. No provider request runs on the read path. Bump the metadata version and reconcile rows if the approved mapping, normalization or scope validation changes.

The two new nonunique indexes use simple collation. `community_discover_prefix` starts with metadata version, active status and moderation status, followed by normalized name. Search uses the closed-open UTF-8 prefix range as an index bound and sorts the matched candidates by descending ObjectId. `community_discover_city` uses the same leading fields followed by canonical city key and descending ObjectId. Scope uses exact stored-kind matching. Unfiltered and category-only requests retain their existing keyset indexes. All queries retain the existing unique Publication entity join and gate before page sizing. The compatibility check for stale rows uses the version-leading prefix index. An unfinished reconciliation returns the existing 503 reference-unavailable envelope for search, city and scope filters. Browse and category-only requests stay available.

## Backfill and rollback

1. Keep the new filtered surface out of shared traffic during reconciliation. Provision and verify both indexes in the target database before exposure. They are declared on the model, outside the explicit startup required-index list.
2. Switch Community profile writers to the corrected revision and drain older writers before running reconciliation. A concurrent corrected profile save writes the current projection atomically. The reconciliation update is conditional on the original source fields and an outdated metadata version.
3. Build the Backend using the approved Contracts overlay. With an explicitly set isolated `MONGO_URI`, run `node dist/scripts/reconcile-community-discover.js --limit=100` for one read-only batch. Use `--apply` to update in that batch and pass `--after=<nextAfter>` to continue. The limit accepts 1–500 and the command processes one ObjectId page per invocation. Start another pass from the beginning until each batch reports zero stale rows. The command creates no indexes, preserves source fields and timestamps, and never sends Community data to an external provider.
4. Verify the readiness query, explain plans and filtered HTTP smoke tests before exposing the route. Rehearse withdrawing the route before reverting writers. Retain the optional internal metadata and both indexes during the initial rollback, then remove only candidate indexes or derived fields separately if approved. Reconcile again after any interval with older profile writers. Retain Publication uniqueness and legacy indexes.

The isolated rollback probe verified dry run, apply, an idempotent retry, exact profile and timestamp preservation, equality of legacy list/detail before and after the backfill, and legacy response equality after removing the derived fields. The compiled CLI independently passed dry run, apply, resume and idempotent retry with scripting disabled. An isolated 3,000-row fixture was reconciled in batches of 500 before the corrected benchmark. [Rollback probe](C:/Users/acami/AppData/Local/Temp/veci-be-006-correction-20261204/discover-rollback-probe.log) · [CLI probe](C:/Users/acami/AppData/Local/Temp/veci-be-006-correction-20261204/discover-backfill-cli-probe.log)

## Repeated benchmark

Both sides used the same deterministic 3,000-Community fixture on loopback MongoDB 8.2.6. Each measurement is the median of three HTTP requests. MongoDB time is the profiled Community aggregate and excludes the separate readiness lookup. Key and document counts come from execution plans. The corrected fixture ran with `--noscripting` and every case returned the same ordered IDs as the reviewed candidate.

| Query | HTTP ms before → after | MongoDB ms before → after | Community keys before → after | Community docs before → after | Publication docs before → after | Cards |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Unfiltered browse | 8.1 → 9.5 | 4 → 4 | 101 → 101 | 101 → 101 | 22 → 22 | 20 |
| Category | 7.3 → 7.9 | 4 → 4 | 101 → 101 | 101 → 101 | 23 → 23 | 20 |
| Canonical city | 46.7 → 9.5 | 42 → 4 | 224 → 101 | 224 → 101 | 24 → 24 | 20 |
| Prefix hit | 9,976.6 → 5.3 | 9,970 → 1 | 2,727 → 5 | 2,727 → 5 | 5 → 5 | 4 |
| Prefix miss | 2,131.6 → 3.6 | 2,122 → <1 | 2,727 → 0 | 2,727 → 0 | 0 → 0 | 0 |
| Combined filters | 1,126.3 → 4.1 | 1,118 → <1 | 278 → 5 | 278 → 5 | 1 → 1 | 1 |
| Browse keyset page two | 8.0 → 6.9 | 5 → 4 | 101 → 101 | 101 → 101 | 23 → 23 | 20 |

The prefix hit, miss and combined plans use `community_discover_prefix`. The city plan uses `community_discover_city`. The readiness lookup examined one index key per filtered request on the reconciled fixture. Prefix plans sort only the candidates selected by the range, subject to all other filters and Publication eligibility. These synthetic timings do not establish target-environment performance. [Before results](C:/Users/acami/AppData/Local/Temp/veci-be-006-independent-d8b88ae9dae64aac874ded146d2e3eb6/discover-benchmark-before.json) · [After results](C:/Users/acami/AppData/Local/Temp/veci-be-006-correction-20261204/discover-benchmark-after.json)

## Validation and independent acceptance

Standalone TypeScript and Backend emit build passed on Node 26.13.1. The full Backend suite passed 194 tests across 23 suites, including the Community E2E suite running with `--noscripting`. The approved artifact was checksum-verified in a locked disposable assembly. Official clean scoped preflight and `git diff --check` passed. Shared dependency pins and lockfiles were preserved. [Backend report](C:/Users/acami/AppData/Local/Temp/veci-be-006-correction-20261204/backend-correction.json)

**P7 handoff to Integration and Contracts.** Contracts 0.11.0 requires `cityId` and `country` strings. For unresolved eligible records the existing strict response still carries the stored display location, and canonical filters exclude those rows. This preserves current browse and parser compatibility but leaves canonical identity ambiguous on those cards. Keep canonical identity separate from legacy display location in the approved transport. If that requires an additive representation, the designated Contracts owner must define and independently approve it with client compatibility and versioning evidence before activation. A strict 0.11.0 parser rejects added card fields, so a change must be coordinated before new fields are emitted. No canonical identity was fabricated.

Independent Integration acceptance still covers the exact correction revision, final P7 representation, the target deployment and index/backfill readiness, and exposure and rollback controls. F1.4 pending acceptance, media restrictions and production restrictions carry forward. All data operations in this handoff were exercised on isolated fixtures.
