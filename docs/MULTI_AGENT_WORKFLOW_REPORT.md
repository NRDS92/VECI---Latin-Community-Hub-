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
- The active GitHub Actions workflows are validation workflows on configured pushes and PRs. Render, EAS and Web hosting can operate independently of those workflows. Provider deployment triggers remain unverified. Public branch rule findings appear below. No remote settings were changed.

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

## Final opening prompts

Open the specified existing workspace in Codex. Use `codex -C '<workspace path>' '<prompt>'` for CLI startup.

### VECI-BE-001

`C:/Users/acami/.codex/worktrees/veci-be/monorepo`

> Start VECI-BE-001 on codex/veci-be-001. Read the local AGENTS.md and apps/backend/AGENTS.md. Use the canonical monorepo at C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo, pinned to 0b401d0679943b027b221089772849af619d5ca4. Load docs/engineering product rules, engineering policies and task registry, and explicitly read .agents/skills/veci-backend-engineering/SKILL.md and .agents/skills/veci-task-handoff/SKILL.md there. Run the report's assigned path and branch preflight from this workspace before editing. Write only within apps/backend/**. Use local fixtures or mocks until isolated services are verified. Record cross-scope dependencies and handoff evidence. No deploy, publish, merge to main, or remote database writes.

### VECI-MOB-001

`C:/Users/acami/.codex/worktrees/veci-mob/monorepo`

> Start VECI-MOB-001 on codex/veci-mob-001. Read the local AGENTS.md and apps/mobile/AGENTS.md. Use the canonical monorepo at C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo, pinned to 0b401d0679943b027b221089772849af619d5ca4. Load docs/engineering product rules, engineering policies and task registry, and explicitly read .agents/skills/veci-mobile-ux/SKILL.md and .agents/skills/veci-task-handoff/SKILL.md there. Run the report's assigned path and branch preflight from this workspace before editing. Write only within apps/mobile/**. Use local fixtures or mocks until isolated services are verified. Record cross-scope dependencies and handoff evidence. No deploy, publish, merge to main, or remote database writes.

### VECI-WEB-001

`C:/Users/acami/.codex/worktrees/veci-web/landing`

> Start VECI-WEB-001 on codex/veci-web-001. Read the local AGENTS.md. Use the canonical monorepo at C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo, pinned to 0b401d0679943b027b221089772849af619d5ca4. Load docs/engineering product rules, engineering policies and task registry, and explicitly read .agents/skills/veci-web-ux/SKILL.md and .agents/skills/veci-task-handoff/SKILL.md there. Run the report's assigned path and branch preflight from this workspace before editing. Write only within Landing product files. Use local fixtures or mocks until isolated services are verified. Record cross-scope dependencies and handoff evidence. No deploy, publish, merge to main, or remote database writes.

Run the following command from the assigned physical workspace before editing. For app or database work also supply the applicable local-service flag from the environment guide with a deliberately configured endpoint.

```powershell
$check = 'C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo/scripts/veci-preflight.mjs'
node $check codex/veci-be-001 apps/backend 0.7.0 '--worktree=C:/Users/acami/.codex/worktrees/veci-be/monorepo' --clean
node $check codex/veci-mob-001 apps/mobile 0.7.0 '--worktree=C:/Users/acami/.codex/worktrees/veci-mob/monorepo' --clean
node $check codex/veci-web-001 . 0.7.0 '--worktree=C:/Users/acami/.codex/worktrees/veci-web/landing' --clean
```

See the [worktree registry](engineering/WORKTREE_REGISTRY.md) and [task registry](engineering/TASK_REGISTRY.md) for role scope, status, dependencies and acceptance.


## Environment and contract coordination

Separate Metro, Next.js and Backend ports. Use per-task env files and disposable databases. The environment guide provides secret-free templates. Use mocks for external write effects and confirm isolated Cloudinary, email and staging accounts before live checks. Consumers use workspace Contracts or registry versions. An unpublished tarball can be tested in a disposable consumer checkout. Integration verifies matching versions and downstream compatibility before an authorized merge. No automatic publication.

## Finalization and readiness

The infrastructure branch is `codex/veci-agent-infrastructure` in each repository. The canonical policies, AGENTS, preflight and Skills are pinned to monorepo commit `0b401d0679943b027b221089772849af619d5ca4`. Landing's local AGENTS is committed at `4ffd234b86dbd07d05088603a9b2d34c13b541a0` and Admin's at `deb1ba15bf5668077e7aaa1f717bbf38d9da65f7`. The branch tips include only reviewed infrastructure, including this evidence update on the monorepo. The inventory is a historical snapshot. Backend and Mobile carry the same canonical commit. Web reads the same pinned files in the local monorepo. To read any pinned file directly, use `git -C "<canonical path>" show <pin>:<relative-path>`. The task registry is maintained by Integration at the current tip of the infrastructure branch.

The Codex app-server skills/list probe returned all seven VECI Skills enabled when queried for the actual Backend and Mobile roots. It returned zero VECI Skills for Landing. The Web opening prompt names the canonical Skill files explicitly. Each checkout independently verified 15 canonical instruction and Skill files against the pin and confirmed local AGENTS presence.

Preflight passed independently with the assigned physical checkout, branch, clean tree, Contracts 0.7.0 and synthetic local endpoint. An unset endpoint and a remote-shaped endpoint failed on all three. Backend and Mobile each rejected the other's physical path and branch. No dotenv files were found in the checked roots or Backend/Mobile app roots. These checks do not start an application, connect to a database or verify an isolated live service. The directory check protects the prescribed startup workflow. It is advisory and does not confer OS-level isolation.

The Integration Engineer is the sole writer for shared docs, both registries, Skills, root config, CI and lockfiles and is interim owner for shared tokens. The designated Contracts Engineer owns schema and version changes. Role scopes do not overlap.

Public GitHub branch metadata reported Landing main protected. Its public rules listed deletion, non-fast-forward updates, pull requests and required status checks. Monorepo and Admin main reported unprotected with no returned public rules. The detailed protection endpoint returned HTTP 401 for all three. No remote settings were modified.

All three workstreams are **READY WITH RESTRICTIONS**. Use local fixtures or mocks. Live integration and device checks that require a write-capable service begin only after its isolation is verified. Landing requires explicit Skill loading. No product tests, live services, PR merges, publishing or deployment were executed in this finalization.
