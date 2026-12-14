# Task registry

Integration is the sole writer. Agents submit handoffs and dependency requests with the task ID. Integration records the request, assigns the resource owner and updates dependents. Registry states are READY, IN_PROGRESS, BLOCKED, REVIEW, INTEGRATED and COMPLETED. READY means workspace and dependencies are verified. INTEGRATED means the authorized integration has landed. COMPLETED means acceptance evidence is recorded.

| Task | Owner | Repo and write scope | Branch and checkout | Contracts | Objective and acceptance |
| --- | --- | --- | --- | --- | --- |
| VECI-BE-001 | Backend Engineer | Monorepo, `apps/backend/**` | [Worktree registry](WORKTREE_REGISTRY.md) | 0.7.0 | Communities Phase 0 technical stabilization. Review lifecycle, permissions, Event registration and reference integrity. Deliver focused coverage of accepted behaviors. |
| VECI-WEB-001 | Web UX/UI Engineer | Landing product files | [Worktree registry](WORKTREE_REGISTRY.md) | 0.7.0 | Web UX/UI optimization. Demonstrate responsive, keyboard and localized UX for the approved scope. |
| VECI-MOB-001 | Mobile UX/UI Engineer | Monorepo, `apps/mobile/**` | [Worktree registry](WORKTREE_REGISTRY.md) | 0.7.0 | Mobile UX/UI optimization. Demonstrate native navigation, accessible controls and device evidence for the approved scope. |

All three tasks are **READY WITH RESTRICTIONS** for local fixture work. Explicitly load Web Skills from the pinned monorepo. Additional restrictions and physical paths are recorded in the worktree registry. The tasks have no intended overlapping source edits. Root lockfiles, CI, shared docs and token artifacts require Integration or the designated owner. Contracts changes go through a dependency request. Web and Mobile can start with validated fixtures after their workspace is authorized. Live write checks depend on isolation and compatible API behavior.

- **VECI-BE-001** uses `veci-backend-engineering`, product rules and the environment guide. Run root build and targeted Jest under the Community module with local disposable MongoMemory. Land changes through an authorized Backend PR and notify clients of externally visible behavior changes.
- **VECI-WEB-001** uses `veci-web-ux`, Landing AGENTS and the design policy. Run Next typegen, TypeScript, Vitest, lint and Webpack build, then collect browser evidence against mocks or isolated API. Coordinate any required contract or lifecycle change before cross-client verification.
- **VECI-MOB-001** uses `veci-mobile-ux`, Mobile AGENTS and the design policy. Run Mobile Jest, type-check, lint and Android export. The Freelancer deletion prerequisite is already in the fetched base.

All workstreams use `veci-task-handoff` and the [integration protocol](INTEGRATION_PROTOCOL.md). This registry prepares the tasks without starting feature work.

## F1.3 ownership and Community lifecycle

| Task | Owner | Status | Evidence and scope |
| --- | --- | --- | --- |
| PH1-CTR-03 | Contracts Engineer with Integration | COMPLETED | Exact `@ndrs92/contracts@0.9.0` candidate `b0bf066b222d79dcc73e859030fc543c094480a7` approved for isolated Backend development. [Approval](PH1_CTR_03_APPROVAL_F1_3_ACTIVATION.md) |
| VECI-BE-004 | Backend Engineer | READY | D-010–D-016 from `707286e652e86bb0f88cb9a7357019d1fcc11abe` on `codex/veci-be-004`. Clean preflight passed. Scope `apps/backend/**`. Use the checksummed 0.9.0 overlay in scratch. [Continuation](PH1_CTR_03_APPROVAL_F1_3_ACTIVATION.md) |

## F1.4 Community post visibility and publishing

| ID | Owner | Status | Dependency or scope |
| --- | --- | --- | --- |
| PH1-CTR-04 | Contracts Engineer with Integration | COMPLETED | Exact `@ndrs92/contracts@0.10.0` candidate `fe900e114d1f0e279bf44fa5f98b813596833a77` approved for isolated Backend development. [Approval](PH1_CTR_04_APPROVAL_F1_4_ACTIVATION.md) |
| VECI-BE-005 | Backend Engineer with Integration | REVIEW | Standard validation passed at `fecfdee497f71fc4a92290bae8faa000c8782d22`. Independent security acceptance and production release remain gated, and media stays restricted. Metadata-only F1.5 design uses accepted F1.3 independently. [Governance](CONTINUOUS_DEVELOPMENT_AND_RELEASE_GOVERNANCE.md) |
| F1.4-MEDIA | Integration, Backend and media infrastructure | PROPOSED | Secure Community Media Delivery. Requires an isolated environment, provider access and revocation tests, and separate production approval. Existing containment remains in force. [Dependency](F1_4_FINAL_ACCEPTANCE_F1_5_TRANSITION.md#f15-technical-dependency-analysis) |
| F1.5 technical design | Integration with Product and Contracts | DESIGN COMPLETE, Product approved | P1–P10 approved. Communities in All deferred. [Activation handoff](PH1_CTR_05_F1_5_ACTIVATION.md) |
| F1.5-GEO-REF | Backend Engineer with Integration | ACCEPTED, reviewed geographic scope | Candidate 94fd4839eb0a1fd9dbd1f14a242fec16238ba0be. Bonn equivalence, Frankfurt separation, subdivisions, Foundation wiring and legacy regressions verified. [Acceptance](PH1_CTR_05_F1_5_ACTIVATION.md#final-geographic-acceptance-and-contracts-activation) |
| PH1-CTR-05 | Contracts Engineer with Integration | APPROVED FOR ISOLATED USE | Exact 0.11.0 candidate c4e6653428574d6b6dd53309bf7d0198e36f6715 and checksum independently verified. [Independent approval and activation](PH1_CTR_05_F1_5_ACTIVATION.md#independent-contracts-approval-and-veci-be-006-activation) |
| PH1-CTR-05-LIST | Integration with Backend and Contracts | CONTRACT APPROVED | Community-only list projection approved in 0.11.0. Live route assigned to VECI-BE-006. [Independent approval and activation](PH1_CTR_05_F1_5_ACTIVATION.md#independent-contracts-approval-and-veci-be-006-activation) |
| VECI-BE-006 | Backend Engineer with Integration | AUTHORIZED, isolated implementation | codex/veci-be-006 from accepted 94fd4839eb0a1fd9dbd1f14a242fec16238ba0be with approved 0.11.0 artifact. Scope apps/backend/**. [Independent approval and activation](PH1_CTR_05_F1_5_ACTIVATION.md#independent-contracts-approval-and-veci-be-006-activation) |

### Deferred F1.5 Product enhancements

Communities in All is a separate deferred Product enhancement. Coverage matching, advanced search and suggestions, profile multimedia, member counts, Event previews, advanced ranking, personalization and internal Community content discovery are also deferred. No implementation assignments are active for these enhancements.

## Repository consolidation

| Task | Owner | Status | Evidence |
| --- | --- | --- | --- |
| C0–C7 repository consolidation | Integration | LOCAL INTEGRATION COMPLETE, RELEASE GATES OPEN | Feature work paused. Native Android acceptance, provider evidence and retirement approval remain open. [Canonical consolidation report](REPOSITORY_CONSOLIDATION.md) |

## VECI-COM-S01 — Community Discovery and Management Integration

LOCAL WEB ACCEPTANCE READY on codex/veci-com-s01 from 1b9cb1ca44f74329c9d42e2af433af21a3fc7582 in the canonical checkout. Web implementation and Integration-owned product and engineering records are in scope. Backend, Mobile, Admin and Contracts are audit-only. Local owner acceptance uses the production API. Merge and release await owner approval. [Capability matrix and handoff](VECI_COM_S01_HANDOFF.md)


Final acceptance correction expands COM-S01 scope to Backend Community discovery and closure handling, shared Community Contracts and Landing. The image representation is explicitly negotiated alongside strict P7. Closure reuses the Owner workflow and adds an authenticated current-request read on the same collection path. Release is deferred pending review.


## EVT-001 — Event Creation and Management

Active in the canonical checkout on codex/evt-001 from e2b83e8. Scope covers Landing event forms and account management, the additive Backend management listing, and focused regression tests. Retain the legacy Events API for existing clients. Owner acceptance precedes merge and deployment.


## COM-008–016 — Membership and Community Profile

Active on codex/veci-com-s02 from cd03a91 in the canonical checkout. Reuse existing membership and manager APIs and EVT-001. Changes to membership policy display and the public Event window are opt-in. Wall interactions remain outside scope. Owner acceptance precedes merge and deployment.

## COM-017–025 — Community Wall completion

Active on codex/veci-com-s02 in the canonical checkout. Scope covers the existing Backend forum, Landing Community profile, and isolated regression tests. Public publishing and attachments remain gated by F1.4 security acceptance. Owner acceptance precedes merge and deployment.

## Business Menus and Happy Hours

| Task | Owner | Repo and write scope | Branch and checkout | Contracts | Objective and acceptance |
| --- | --- | --- | --- | --- | --- |
| BUS-002-B1 | Backend and Contracts | Monorepo, offers and lifecycle | `codex/bus-002-b`, `C:/vcb` | Additive, aligned at 0.12.0 | REVIEW. Menu drafts, publication, admin hide, reporting, and retention. Production controls off. [Evidence](BUSINESS_OFFERS.md) |
| BUS-002-B2 | Backend and Contracts | Monorepo, offers and scheduling | `codex/bus-002-b`, `C:/vcb` | Additive, aligned at 0.12.0 | REVIEW. Happy Hour drafts, publication, pause, recovery, and derived availability. DST policy and release pending owner acceptance. [Evidence](BUSINESS_OFFERS.md) |
| BUS-002-B3 | Backend and provider owner | Monorepo, scoped menu assets | `codex/bus-002-b`, `C:/vcb` | Additive, aligned at 0.12.0 | BLOCKED for operational use. Registry and disabled routes present. Private delivery, malware validation, and provider revocation unverified. Isolated reference cleanup tested. [Restrictions](BUSINESS_OFFERS.md) |
