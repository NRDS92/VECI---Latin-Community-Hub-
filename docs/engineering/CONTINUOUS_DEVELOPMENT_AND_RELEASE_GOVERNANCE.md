# Continuous Development and Release Governance

Track readiness per workstream and exact revision. Record each gate as pending, passed, passed with restrictions, or blocked. Include the accountable owner, supporting evidence, applicable environments, and scope of any restriction. A task may advance through its Development Gate while another task has an outstanding acceptance or release requirement, when the dependency record shows that the work is independent.

## Gates

| Gate | Decision and evidence |
| --- | --- |
| Development | Authorizes isolated implementation. Record approved scope, owner and write scope, direct dependencies, an accepted or explicitly designated source revision, branch and separate worktree, compatible Contracts and local fixtures. Assign and verify the workspace before code changes. |
| Integration | Authorizes entry to a shared integration environment. Require successful build and standalone TypeScript, relevant automated suites, legacy and affected consumer compatibility, exact dependency and checksum checks, and recorded restrictions and rollback. Record the shared environment and who authorizes admission. An integration admission decision alone grants no merge authority. |
| Acceptance | Determines whether the feature satisfies its approved functional and technical requirements. Preserve independent review, required security and privacy evidence, concurrency checks, and any feature-specific acceptance criteria. Record which precise revision and surfaces were accepted. |
| Release | Authorizes production enablement or deployment. Require the applicable acceptance, compatibility, security, privacy, operational, migration and rollback checks and explicit release authority. Record the exact deployed revision and package hashes only after independently verifying them. |

Existing approvals and outstanding criteria carry forward at their recorded scope. Development approval does not grant Integration, Acceptance or Release approval. Respect provider and tool access requirements throughout.

## Dependency classification

Classify a dependency at the earliest gate it actually blocks and record any additional affected gates. Include its owner, exact affected component or interface, evidence that the planned scope requires it, and the smallest resolution. Check whether an accepted baseline, fixture, existing projection or smaller scope can make the work independent.

| Classification | Evidence required |
| --- | --- |
| Development-blocking | The scoped task cannot be implemented from its designated baseline with approved interfaces or fixtures. An undefined Product behavior, missing shared contract or unassigned workspace qualifies only where the work actually requires it. |
| Integration-blocking | The candidate cannot safely enter shared validation because a package, schema, consumer, environment or compatibility prerequisite is missing. |
| Acceptance-blocking | A required functional, technical, security or privacy criterion has failed or remains unverified. Keep the specific criterion open. |
| Release-blocking | Production safeguards, deployment authorization, data migration, operational readiness or production-specific security and privacy evidence remain open. |

Apply a block to dependent scope. Document the link before extending the block to another workstream. Preserve the original finding, requirement and evidence when a different scope proceeds.

## Baselines and rollback

| Baseline | Recorded revision and use |
| --- | --- |
| Last independently accepted Communities Backend checkpoint | F1.3 at `9bff66e1b9f4af6cb386a4ea2b661f0e922192ed`. Functional acceptance with its recorded nonblocking follow-ups applies. |
| Stable integration reference | Designate that same F1.3 commit plus the approved `@ndrs92/contracts@0.9.0` artifact from `b0bf066b222d79dcc73e859030fc543c094480a7` as the reproducible Communities reference and fallback for isolated integration planning. This designation does not record a shared environment deployment or a stable-branch merge. |
| Current F1.4 candidate | `fecfdee497f71fc4a92290bae8faa000c8782d22`, correction `dd196edd265aacbdfb8ccaab198d5ef1b124b059`, and approved `@ndrs92/contracts@0.10.0` from `fe900e114d1f0e279bf44fa5f98b813596833a77`. Standard validation passed. Independent acceptance remains pending. |
| F1.5 design baseline | Accepted F1.3 Backend for the public query and Foundation projection. Approved Contracts 0.10.0 is the designated additive **Contracts design** source for preserving all exports. No F1.5 Backend or Contracts implementation candidate exists yet. |
| Production | Exact deployed revision and dependency set are unverified. A Git branch or tracking ref alone supplies no deployment evidence. Production remains blocked. |

Candidate dependencies flow from accepted F1.3 Backend and Contracts 0.9.0 to the public Community profile, Foundation fields and Publication gates used by F1.5. F1.4 separately depends on the F1.3 base and Contracts 0.10.0, with its own acceptance and media gates. F1.5 implementation requires the agreed PH1-CTR-05 artifact, scoped Product decisions and an assigned workspace. It does not import F1.4 publishing or wall behavior.

Preserve exact accepted refs and checksum-verified artifacts. To recover an isolated assembly, recreate it from the pinned accepted commit and approved artifact and rerun its scope checks. Keep new transport versioned and remove or disable opt-in exposure when supported, while retaining legacy handlers and parsers. Before a production change, require a reviewed revision/package rollback, data and index compatibility plan, and a rehearsal where applicable. Leave unfinished candidates off stable branches.

[F1.3 acceptance and reference artifact](F1_3_COMPLETION_F1_4_TRANSITION.md) · [F1.4 candidate and validation](F1_4_FINAL_ACCEPTANCE_F1_5_TRANSITION.md)

## Feature isolation and continuous validation

The reviewed Backend uses separate versioned Community routes alongside legacy routes. The F1.4 candidate mounts its publishing routes when the app starts. The scoped Backend and Mobile source review found no dedicated runtime feature flag controlling Community publishing or Discover route enablement. Versioned opt-in separates representations but does not suppress a mounted route. Until a release-control mechanism is verified, keep unfinished code on isolated branches and keep the endpoints and consumers out of shared or deployed baselines. Where a supported flag is verified, use a default-off configuration and test both states. If controlled co-deployment is required, request a separate server-side route and client rollout control with independently tested default-off and rollback behavior. Authorization, database predicates and transaction integrity apply regardless of the flag.

During implementation, run focused suites after relevant changes. Before Integration, use the existing CI workflow and applicable Backend, Contracts and affected consumer regressions. For mixed local pins, install the locked dependencies first and overlay the checksum-verified Contracts artifact in a disposable assembly. Keep shared pins and lockfiles unchanged until Integration authorizes a coordinated update. Reuse earlier evidence only when the reviewed revision or relevant inputs, artifact, configuration and fixture scope still match. Record reviewed differences, omitted checks and outstanding independent acceptance explicitly. Repeat affected tests when dependencies or behavior change.

## Workstream decisions and exact next actions

**F1.4 VECI-BE-005 remains in REVIEW.** Preserve the 191/191 Backend and 152/152 Contracts results and the successful build, TypeScript, exact legacy parser and official preflight. The Daybreak workflow was unavailable to this session. Independent security reacceptance remains an Acceptance Gate requirement and prevents F1.4 release. Continue withholding stored post attachment URLs and rejecting new post attachments. Historical exposure and provider-side revocation remain unverified. F1.4-MEDIA is a proposed separate dependency requiring an authorized isolated provider environment. No media or production approval is implied.

**F1.5 technical design is authorized now** for Integration, Product and Contracts. Use accepted F1.3 public Community metadata, Foundation projections and Publication eligibility. Scope the first surface to Community-only cards. Apply published, approved and operational eligibility before filtering, counts and pagination. Keep wall content, internal posts, post counts, restricted media and global post discovery out of the design. Preserve legacy Discover responses, filters, source composition and compatibility. Review supported filters against canonical reference data. Keep client opt-in and mixed Discover as distinct downstream decisions.

**Prepare PH1-CTR-05 and its existing LIST dependency.** Integration owns the assignment, Contracts owns the future candidate, and Product owns filter and ordering semantics. Use `fe900e114d1f0e279bf44fa5f98b813596833a77` as the proposed additive Contracts source base. Define the bounded query, allowlisted public card and page schemas, cursor validation, errors and legacy/consumer fixtures. Record decisions on category taxonomy and unclassified records, anchor versus coverage matching, search fields and normalization, and deterministic order. Ranking, recommendations and mixed-source activation require their own decisions. Contracts implementation starts only after the applicable behavior, owned write scope and isolated assignment are registered.

**Prepare the Backend assignment without opening an implementation worktree.** After Product scope and an independently approved PH1-CTR-05 artifact are recorded, Integration can register an isolated Backend task from `9bff66e1b9f4af6cb386a4ea2b661f0e922192ed`, verify the package overlay and fixtures, and decide the F1.5 Development Gate. Pending F1.4 security acceptance alone does not block this metadata-only work from that baseline. A future scope that consumes F1.4 publishing must record it as a new direct dependency before proceeding.

[Phase 1 design and Discover contract](C:/Users/acami/.codex/worktrees/veci-phase03-review/monorepo/COMMUNITIES_PHASE_1_TECHNICAL_DESIGN.md:135) · [F1.5 dependency analysis](F1_4_FINAL_ACCEPTANCE_F1_5_TRANSITION.md#f15-technical-dependency-analysis)
