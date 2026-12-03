# Worktree registry

| Task | Owner | Repo | Branch | Base commit | Worktree path | Write scope | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| VECI-BE-001 | Backend Engineer | Monorepo | `codex/veci-be-001` | `6da191e354acb3a577003f503b53bb9cd6646a01` | `C:/Users/acami/.codex/worktrees/veci-be/monorepo` | `apps/backend/**` | READY WITH RESTRICTIONS. Local fixtures only until Mongo and providers are verified. |
| VECI-MOB-001 | Mobile UX/UI Engineer | Monorepo | `codex/veci-mob-001` | `6da191e354acb3a577003f503b53bb9cd6646a01` | `C:/Users/acami/.codex/worktrees/veci-mob/monorepo` | `apps/mobile/**` | READY WITH RESTRICTIONS. Use mocks or fixtures until an isolated API is verified. |
| VECI-WEB-001 | Web UX/UI Engineer | Landing | `codex/veci-web-001` | `c737fde4f274969e26ccfe630ec09657b8ec2613` | `C:/Users/acami/.codex/worktrees/veci-web/landing` | Landing product files | READY WITH RESTRICTIONS. Read pinned Skills explicitly and use fixtures until an isolated API is verified. |
| PH1-CTR-03 | Contracts Engineer | Monorepo | `codex/veci-ctr-003` | `71b8b7b2b4a39c754e5cad8d0b91e8651ee2e5fc` | `C:/Users/acami/.codex/worktrees/veci-ctr-003/monorepo` | `packages/contracts/**` | COMPLETED. Local 0.9.0 candidate approved for isolated Backend development. [Approval](PH1_CTR_03_APPROVAL_F1_3_ACTIVATION.md) |
| VECI-BE-004 | Backend Engineer | Monorepo | `codex/veci-be-004` | `707286e652e86bb0f88cb9a7357019d1fcc11abe` | `C:/Users/acami/.codex/worktrees/veci-be-004/monorepo` | `apps/backend/**` | READY. Clean 0.7.0 preflight passed. Apply only the approved 0.9.0 artifact in scratch. [Activation](PH1_CTR_03_APPROVAL_F1_3_ACTIVATION.md) |

These assignments reserve the paths and describe workstream readiness. Confirm workspace write authorization in each new Codex session before editing. Integration updates this registry. Create Admin and Contracts worktrees when assigned tasks need isolated concurrent writers. Preserve the existing Contracts candidate and all legacy checkouts. The old Freelancer branches are already ancestors of fetched main. No long-lived integration branch is needed for these workstreams.
