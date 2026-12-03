# F1.3 dependency closure and Contracts activation

## Closed dependency · F1.2

F1.2 is **PASSED WITH NONBLOCKING FOLLOW-UPS** at Backend `707286e652e86bb0f88cb9a7357019d1fcc11abe`. The current branch tip matches the existing independent acceptance. Gates A–E cover D-007, D-008, D-009, cross-instance membership races, account deletion, counters, notifications, Phase 0 and F1.1 regressions, and strict legacy and Foundation compatibility. The accepted evidence includes 157 Backend and 85 Contracts tests plus a two-process replica-set check. No mandatory check was left open, so the review was not restarted. [F1.2 acceptance](F1_2_COMPLETION_F1_3_TRANSITION.md)

## Activated dependency · PH1-CTR-03

The Contracts Engineer is the next owner. The new clean worktree is `C:/Users/acami/.codex/worktrees/veci-ctr-003/monorepo` on `codex/veci-ctr-003`, based on reviewed F1.1 Contracts source `71b8b7b2b4a39c754e5cad8d0b91e8651ee2e5fc`. Authorize writes only in `packages/contracts/**`. Keep shared root and Mobile dependency pins and lockfiles unchanged. No F1.3 candidate artifact was found at activation. The existing 0.8.0 artifact is the approved F1.1 baseline only.

Integration ran the official preflight. It returned the expected `Workspace contract versions disagree` because the approved source base declares 0.8.0 while shared pins and the lockfile remain 0.7.0. Integration independently verified the worktree path, branch, clean state, exact HEAD and unchanged root and Mobile manifests and lockfile against `34ae0e0`. Use locked 0.7.0 installation followed by Contracts-only overlay in a disposable assembly. Keep the preflight and shared pins intact.

### Exact continuation prompt · Contracts Engineer

> Start PH1-CTR-03 in `C:/Users/acami/.codex/worktrees/veci-ctr-003/monorepo` on `codex/veci-ctr-003` at `71b8b7b2b4a39c754e5cad8d0b91e8651ee2e5fc`. Read local AGENTS instructions, the Contracts Skill, canonical PRODUCT_RULES.md and F1_3_ACTIVATION_HANDOFF.md from `C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo/docs/engineering`, and the Phase 1 technical design. Retain the deliberate 0.7.0 shared-pin versus isolated 0.8.0 source split. Work only in packages/contracts. Produce a versioned opt-in candidate covering private Owner transfer proposals, named successor consent, authorized ownerless representation and lifecycle/suspension reasons, recovery requests distinct from applicant consent and platform review, and eligible Owner closure requests and platform decisions. Define opt-in suspension notices with stable deduplication context. Reuse compatible IDs, enums, envelopes and DTOs. Strict 0.7.0 Community and notification shapes and approved 0.8.0 Foundation projections must still parse without lifecycle fields or new enum values. Preserve the existing account deletion conflict envelope and Event eligibility rules. Keep private lifecycle identifiers and reasons out of public and legacy payloads. Scope authority to approved D-010–D-016 and leave unresolved cancellation, expiry, retention and Event visibility outside this candidate. Run schema and compatibility tests, build ESM/CJS/types, and smoke-test both module formats and TypeScript in disposable consumers. Produce a local candidate tarball and report the full commit, version, path, SHA-256, pack list and validation. Return it to Integration for focused independent approval before VECI-BE-004 activation. Do not edit Backend, consumer pins, or root lockfiles, publish, push, merge or deploy.

[Canonical product decisions](PRODUCT_RULES.md) · [F1.3 activation handoff](F1_3_ACTIVATION_HANDOFF.md) · [Phase 1 technical design](C:/Users/acami/.codex/worktrees/veci-phase03-review/monorepo/COMMUNITIES_PHASE_1_TECHNICAL_DESIGN.md)

## Conditional Backend activation · VECI-BE-004

Status is **BLOCKED** pending independent PH1-CTR-03 candidate approval. At approval, record the exact artifact and checksum, provision a clean registered worktree from `707286e652e86bb0f88cb9a7357019d1fcc11abe`, limit writes to `apps/backend/**`, execute preflight and issue the implementation handoff against the reviewed artifact. No Backend worktree or implementation was started.

| Batch | Approved scope boundary |
| --- | --- |
| F1.3-A · Ownership Transfer | Eligible active Admin explicitly accepts. Update owner pointer and both memberships atomically. Former Owner remains a Member. Preserve counts and approved resources. |
| F1.3-B · Owner Account Deletion | After unrelated safeguards pass, atomically suspend as ownerless, reconcile Publication and remove personal references. Block new attendance immediately, preserve Events and registrations, and deliver deduplicated notices after the committed transition. The required Event behavior ships with this batch. |
| F1.3-C · Community Recovery | Active Admin may apply. Keep applicant, named successor consent and platform review distinct. Revalidate eligibility and existing moderation restrictions at transactional assignment. |
| F1.3-D · Voluntary Closure | Eligible Owner requests review. Platform approval stops operations and reconciles Publication. Preserve collective resources and linked Events within the approved policy. |
| F1.3-E · Event Continuity and Integration | Verify the behavior introduced with B across suspension and recovery, existing attendance and notification replay, including cross-instance concurrency and rollback. Preserve Phase 0, F1.1 and F1.2 behavior. |

Completed UX/UI revisions remain independent. Integration wiring is `5f2cbf7a584b6dc0f546f3d7934eb36774b4ca4b`, UX handoffs are `e8f85e3bbf02284fa44a98aaab2c8e6db4c17abe`, and the Web isolation candidate is `cab8afbb9800a9c5e6d9f6ad0fb5e55ccf1dc9bf`. No Mobile or Web worktrees were modified. Production remains blocked.
