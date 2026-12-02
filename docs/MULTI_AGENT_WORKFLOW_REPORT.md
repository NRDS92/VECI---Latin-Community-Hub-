# VECI multi-agent workflow report

## Executive summary

Phase −1 established separate Backend, Mobile and Web task branches and worktrees, shared ownership and coordination docs, repository-local guidance, seven role Skills, and an advisory preflight. Existing feature branches and working changes were preserved. No Communities stabilization or UX/UI feature work started. No package was published and no application was deployed.

## Repository inventory

| Repository | Active source checkout | Existing branch and HEAD | Fetched main |
| --- | --- | --- | --- |
| NRDS92/VECI---Latin-Community-Hub- | `C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo` | `feat/freelancer-deletion` at `c815db8745d2713eb374abb2e56ed7b8e361236c` | `6da191e354acb3a577003f503b53bb9cd6646a01` |
| NRDS92/Veci-web-app | `C:/Users/acami/Desktop/VECI-WORKSPACE/landing` | `feat/freelancer-v1` at `59c76712581d3617344df82bb4958bc70ae29bc8` | `c737fde4f274969e26ccfe630ec09657b8ec2613` |
| NRDS92/Veci---Admin | `C:/Users/acami/Desktop/VECI-WORKSPACE/admin` | `feat/freelancer-v1` at `b33fa27d6353874b5440012c84b45933636f8bb0` | `693660004771f174b4d41d73486ba117bedcbd87` |
| veciUi | `C:/Users/acami/Desktop/veciUi` | `main` at `47f8236b569e2f3bbcca1f0adf9eff323b57fa2d` | No origin configured in inspected metadata |

The [checkout inventory](engineering/CHECKOUT_INVENTORY.md) covers 36 visible checkout paths and records branches, dirty and untracked paths, remotes, lockfiles, workflows and registered worktrees. The three active source checkouts started clean. The original Desktop monorepo and alternate Landing/Admin work are separate. The existing Contracts release candidate at `fa9ecea` was preserved. No existing checkout switched branches. Current fetched main already contains the deletion commits previously needed by the initial Mobile and Web bases.

## Development commands and CI

- Monorepo uses npm and the root lockfile for Backend, Mobile and Contracts. Use `npm ci`, `npm run dev` for Backend, and `npm run start --workspace=mobile` for Expo. Contracts build and test via `npm run build --workspace=@ndrs92/contracts` and `npm run test --workspace=@ndrs92/contracts`. CI validates Contracts, root build/Jest, Mobile Jest, type-check/lint and Android export. The in-tree Vite Landing app has its own lockfile and `npm run dev`. Its deployment role is unresolved.
- Landing and Admin use npm with independent lockfiles and `npm run dev`. Landing CI runs typegen, type-check, tests, lint and Webpack build. Admin CI runs typegen, type-check, lint and Webpack build. Admin tests are available locally via `npm test`.
- veciUi uses npm with its own lockfile. Local commands include `npm run dev`, `npm run storybook`, `npm test` and `npm run test:e2e`. No release automation was established.
- The active GitHub Actions workflows are validation workflows on configured pushes and PRs. Render, EAS and Web hosting can operate independently of those workflows. Provider triggers and branch protections remain unverified. No remote settings were changed.

## Architecture and responsibilities

```mermaid
flowchart LR
  I["Integration owner and canonical registries"]
  B["Backend / VECI-BE-001"]
  M["Mobile / VECI-MOB-001"]
  W["Landing / VECI-WEB-001"]
  A["Admin engineer"]
  C["Designated Contracts owner"]
  I --> B & M & W & A & C
  C -->|"Workspace schemas"| B & M
  C -->|"Versioned artifact"| W & A
  M & W & A -->|"Isolated API or validated fixtures"| B
  B -->|"Local database or MongoMemory"| D["Disposable data"]
```

Source boundaries, shared writers, PR requirements and the handoff template are in the [integration protocol](engineering/INTEGRATION_PROTOCOL.md). Existing [architecture](ARCHITECTURE.md) is reused. Canonical additions cover [product rules](engineering/PRODUCT_RULES.md), [Contracts](engineering/CONTRACTS_POLICY.md), [design governance](engineering/DESIGN_SYSTEM_POLICY.md), and [environment isolation](engineering/DEVELOPMENT_ENVIRONMENTS.md). The workflow adds root and nested monorepo AGENTS and extends the existing Landing and Admin instructions.

## Skills and workspace discovery

The monorepo holds `veci-backend-engineering`, `veci-contracts-management`, `veci-mobile-ux`, `veci-web-ux`, `veci-admin-engineering`, `veci-integration` and `veci-task-handoff` under `.agents/skills`. Each uses standard SKILL.md name and description metadata. Discovery by a new Codex session was not verified. These task worktrees use clean fetched commits. The infrastructure files are local, uncommitted changes in the source checkouts pending review, so task agents need explicit guidance until the infrastructure is integrated. When opening a session, verify the expected Skill appears. If it does not, load the canonical SKILL.md explicitly or have Integration install a reviewed copy into that workspace's `.agents/skills` or the supported user-level Skills directory. Keep the monorepo as canonical source. The user-level directory was left untouched.

## Open workspaces

Run the following PowerShell lines separately. The opening prompt gives each agent the canonical source until repo-local guidance lands on the task branches.

```powershell
$governance = 'C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo'
codex -C 'C:/Users/acami/.codex/worktrees/veci-be/monorepo' "Open VECI-BE-001. Read AGENTS.md, apps/backend/AGENTS.md and docs/engineering/TASK_REGISTRY.md from $governance."
codex -C 'C:/Users/acami/.codex/worktrees/veci-mob/monorepo' "Open VECI-MOB-001. Read AGENTS.md, apps/mobile/AGENTS.md and docs/engineering/TASK_REGISTRY.md from $governance."
codex -C 'C:/Users/acami/.codex/worktrees/veci-web/landing' "Open VECI-WEB-001. Read C:/Users/acami/Desktop/VECI-WORKSPACE/landing/AGENTS.md and docs/engineering/TASK_REGISTRY.md from $governance."
```

Use the [worktree registry](engineering/WORKTREE_REGISTRY.md) for precise bases and [task registry](engineering/TASK_REGISTRY.md) for validation, dependencies and acceptance. Admin and Contracts will use dedicated worktrees when concurrent tasks need them.

## Environment and contract coordination

Separate Metro, Next.js and Backend ports. Use per-task env files and disposable databases. The environment guide provides secret-free templates. Use mocks for external write effects and confirm isolated Cloudinary, email and staging accounts before live checks. Consumers use workspace Contracts or registry versions. An unpublished tarball can be tested in a disposable consumer checkout. Integration verifies matching versions and downstream compatibility before an authorized merge. No automatic publication.

## Validation and readiness

`scripts/veci-preflight.mjs` checks the current branch, dirty and out-of-scope paths, changed lockfiles, contract pins and optional local environment variables. For example, from the Backend worktree, invoke it via the canonical source with `codex/veci-be-001 apps/backend 0.7.0 --clean --local-backend` after setting local environment values. Use `.` for Web or Admin product scope and the corresponding flag. The script validates process variables and local URL patterns. Review dotenv, resolved client config, committed PR paths, actual database ownership and external service access separately. AGENTS, registries and local preflight are advisory.

Verified clean named task branches at the registry SHAs, metadata on all seven Skills, JavaScript syntax, valid preflight inputs, and rejection of incorrect branch, scope, contract version, dirty state and a remote database URL. The bundled Skill validator could not run because the default Python launcher was inaccessible. Product test suites and deployment checks were outside this infrastructure validation.

Concurrent work is ready against local fixtures once each session has scoped write access and has read the canonical guidance. Live integration remains blocked on isolated services. Provider protection, automatic Skill discovery and the durable integration of this infrastructure remain open.
