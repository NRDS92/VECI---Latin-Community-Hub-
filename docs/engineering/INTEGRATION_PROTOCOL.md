# Integration protocol

Use the [architecture](../ARCHITECTURE.md), [product rules](PRODUCT_RULES.md), [contracts policy](CONTRACTS_POLICY.md), [design policy](DESIGN_SYSTEM_POLICY.md), and [environment guide](DEVELOPMENT_ENVIRONMENTS.md) at the reviewed monorepo revision. Companion repositories link to this canonical location through their local AGENTS instructions.

| Role | Write scope |
| --- | --- |
| Backend | `apps/backend/**` and its domain tests |
| Mobile | `apps/mobile/**` |
| Contracts | `packages/contracts/**`, designated owner only |
| Web | Landing product files |
| Admin | Admin product files |
| Integration | CI, root configuration, lockfiles, workflow docs, both registries, cross-repository coordination, conflict resolution and release preparation |

The Integration Engineer is the sole writer for shared governance, both registries, Skills, root configuration, lockfiles and CI across these repositories. The Contracts Engineer is the sole writer for shared schemas and package version. Integration is the interim sole writer for any shared token source until a design-system owner is designated in the task registry. All roles may read adjacent repos. Record cross-scope needs as dependency requests. Use one physical worktree per concurrent task. Check refs, dependencies, worktree registry and status before editing. Create unique branches. Preserve local changes and avoid force-pushes, destructive Git commands, and automatic merges. Refresh upstream before integration when network access permits. Add an integration branch only when dependencies need joint verification, record its base and purpose, and retire it through the authorized Git process after review.

Lifecycle: register, verify workspace and scope, implement, run repository checks, hand off, prepare a PR, verify compatibility, review, and integrate through the authorized process. Require contract build and tests, Backend checks and affected client checks before integrating shared contract changes. Use isolated live-flow tests when behavior depends on cross-client state. PRs include task ID, scope and repositories, contract version, tests and skipped coverage, migration, deployment dependencies and rollback. Recommend required CI, review and no force pushes on default branches. Provider settings require separate authorization.

## Independent gates

Use the [continuous development and release governance](CONTINUOUS_DEVELOPMENT_AND_RELEASE_GOVERNANCE.md) to record Development, Integration, Acceptance and Release separately. Apply unresolved criteria to the scopes and environments that depend on them. Keep exact baseline and artifact evidence with each decision.

## Handoff template

- Task ID, owner, branch and commit
- Summary and modified files
- API changes and contract version or schema changes
- Dependencies and shared resources touched
- Tests run, results and evidence
- Known issues and blockers
- Integration actions and order

Definition of done: acceptance evidence is linked, readiness and dependencies are recorded, and the authorized integration is verified before marking the task completed.
