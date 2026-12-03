# Controlled visual migration authorization

The Product Owner authorized incremental visual changes to the existing product. **VM-01-WEB is READY. VM-01-MOB is BLOCKED pending Mobile V2.1C acceptance.** Local implementation only. Production remains blocked under the existing release gates.

## Verified baseline and ownership

| Surface | Verified local baseline | Owner and boundary |
| --- | --- | --- |
| Web | `cab8afbb9800a9c5e6d9f6ad0fb5e55ccf1dc9bf` on clean `codex/veci-web-001`, `C:/Users/acami/.codex/worktrees/veci-web/landing` | Web UX/UI Engineer. Existing worktree and branch. Use one writer. VM-01 permits Web shell and styling changes only. |
| Mobile | `0f41023025592e91a82922b6e724093159ae58cd` on clean `codex/veci-mob-001`, `C:/Users/acami/.codex/worktrees/veci-mob/monorepo` | Mobile UX/UI Engineer. Current authorization covers V2.1C consolidation, while visual migration waits. |
| Tokens and wiring | `@veci/design-tokens@1.0.0` from `deb2a4502eb3de0229c01134b6aa5e38d852025b`. Archive SHA-256 `37e4caf6d0da442a2f78d00e49d57e44102dc92b4ffd626b868e0e075a26e6c7`. | Integration owns the canonical source, dependency wiring and shared lockfiles. Web already vendors the verified archive. |
| Typography · DS-002 | Approved exact font assets in Integration commit `5f2cbf7a584b6dc0f546f3d7934eb36774b4ca4b`. | Integration owns the asset manifest and licenses. Platform owners verify authorized loading and render evidence. The documented system fallback is approved for visual migration. |

Both consumer preflights passed with clean trees, assigned branches, Contracts 0.7.0 and explicit loopback API values. The Web isolation candidate is the one commit above reviewed V2.1B. Keep **VECI-WEB-001-ISO** separate. Its route and generated-artifact release acceptance are independent of VM-01, and VM-01 must preserve that boundary. [V2.1C handoffs](V2_1C_IMPLEMENTATION_HANDOFFS.md)

## Migration batches

| Batch | Local status | Scope and entry criteria |
| --- | --- | --- |
| VM-01 · Global Visual Foundation | Web READY. Mobile BLOCKED. | Apply canonical canvas, text, base type and paired surface colors in the owning app shell. Preserve existing layout structure and theme selection. |
| VM-02 · Buttons and Controls | QUEUED | Existing button and control presentation and interaction states. Keep action, focus, submit, and validation behavior. Start after VM-01 evidence and review. |
| VM-03 · Content Cards | QUEUED | Existing cards, static badges and avatars. Preserve links, content, ordering, queries, and conditional states. |
| VM-04 · Forms | QUEUED | Existing labels, spacing, fields and error presentation. Preserve required fields, validation, payloads, and submission. |
| VM-05 · Detail Pages | QUEUED | Existing typography, surfaces, responsive spacing and borders. Preserve route behavior, displayed content and all interactions. |
| VM-06 · Visual Regression and Consistency | QUEUED | Consolidate remaining visual inconsistencies within the approved scope and rerun accumulated evidence. |

The later batches are registered for sequencing. Start each platform batch from its previously reviewed revision. Mobile uses the same batch sequence after its activation gate.

## Exact Web continuation · VM-01-WEB

Open `C:/Users/acami/.codex/worktrees/veci-web/landing` and run the following before editing. If it has advanced, record the intervening diff and reconcile scope with Integration before proceeding.

```powershell
$integration = 'C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo'
$worktree = 'C:/Users/acami/.codex/worktrees/veci-web/landing'
Set-Location -LiteralPath $worktree
$env:NEXT_PUBLIC_API_URL = 'http://127.0.0.1:5317/api/v1'
node "$integration/scripts/veci-preflight.mjs" codex/veci-web-001 . 0.7.0 "--worktree=$worktree" --clean --local-web
if ($LASTEXITCODE -ne 0 -or (git rev-parse HEAD) -ne 'cab8afbb9800a9c5e6d9f6ad0fb5e55ccf1dc9bf') { throw 'Unexpected Web baseline' }
```

> Implement VM-01-WEB from this baseline. Capture before evidence first. Import the verified package's Web CSS export in the owning application stylesheet and bind existing app-shell background and foreground aliases to its semantic roles. Use system Light/Dark at the root and paired foreground/background roles for shared shell surfaces you change. Apply visual hierarchy and the existing documented fallback without introducing a different brand font. Keep the existing route tree, providers, behavior and feature components intact. Restrict changes to the shared global stylesheet, the visual theme attribute on the existing root layout, and any directly affected shared shell styles needed for contrast. No component migrations from VM-02 onward. Preserve production showcase isolation, run the evidence checklist below, record the exact revision and stop for Product Owner review.

## Evidence required for every batch

- Capture before and after against the same fixture data, route, locale and viewport. Record the baseline and candidate SHAs, token version, theme and font status. Include Light and Dark, desktop and narrow viewport evidence. Include a long localized string where the change can affect wrapping.
- Verify representative existing behavior on the affected surface using local fixtures or mocks. For Web, run type generation, TypeScript, full existing tests, scoped lint and production build. Check keyboard focus, reflow at 320 CSS px, and the foreground/background pairings actually rendered. For native, check both themes, text scaling, touch targets, accessibility semantics and the available device evidence.
- Keep production routes and build-artifact isolation checks for the showcase. Record unavailable checks as pending. Do not change business logic, API behavior, Contracts, authentication, permissions, routing, form validation, membership, moderation, search or data models.

## Mobile activation prerequisites

The wiring implementation is complete. Its scoped Integration commit `5f2cbf7a584b6dc0f546f3d7934eb36774b4ca4b` already passed offline install, typed token resolution and Android Metro probe. It does not yet appear in the ancestry of the Mobile consumer baseline. The Mobile owner should apply that exact approved commit using the existing V2.1C handoff. No new dependency selection or lockfile edit is required.

1. Apply the wiring, verify the archive and run the locked setup in the Mobile worktree.
2. Finish V2.1C consolidation. The six reusable primitives live in `apps/mobile/src/shared/ui/primitives/`, and the standalone showcase consumes them. Pass the Badge, Avatar and Divider regressions, app and fixture checks, Android exports and production fixture exclusion check.
3. Integration reviews the exact consolidation revision and records it as the Mobile VM-01 baseline. Continue native typography and platform verification as separate release evidence. No Mobile visual migration before acceptance.

DS-002 is an asset approval with consumer verification pending. Bricolage Grotesque 700/800 and Manrope 400/500/600/700, their checksums, and matching notices are in the [approved manifest](../../assets/brand/fonts/manifest.json). Integration verified browser loading and Android packaging. Client loading and iOS face/weight and scaling evidence remain open. Web VM-01 can use the approved system fallback and should record the actual font used. [Loading instructions](V2_1C_IMPLEMENTATION_HANDOFFS.md#ds-002-approved-asset-manifest-and-loading)

Communities F1.3 and PH1-CTR-03 remain under their existing approvals. No merges, pushes or deployments are authorized by this handoff.
