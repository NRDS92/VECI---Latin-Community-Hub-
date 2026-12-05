# V2.1C controlled implementation handoffs

V2.1B is accepted as **PASS WITH FOLLOW-UPS** for isolated development. Scope is limited to Mobile consolidation, Web showcase isolation, and the DS-002 asset checkpoint.

| Surface | Verified revision | Worktree |
| --- | --- | --- |
| Mobile | `0f41023025592e91a82922b6e724093159ae58cd` on `codex/veci-mob-001` | `C:/Users/acami/.codex/worktrees/veci-mob/monorepo` |
| Web | `4db75cea37a4f36d795dfce1659128c3c4272f9a` on `codex/veci-web-001` | `C:/Users/acami/.codex/worktrees/veci-web/landing` |
| Integration wiring and font assets | `5f2cbf7a584b6dc0f546f3d7934eb36774b4ca4b` on `codex/veci-agent-infrastructure` | `C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo` |

## Integration-owned Mobile wiring

Integration is the sole writer for the Mobile dependency entry and shared root lockfile. The Integration commit adds a single runtime dependency in `apps/mobile/package.json`, its workspace and package records in the root `package-lock.json`, and the repository-relative `apps/mobile/vendor/veci-design-tokens-1.0.0.tgz`. No Contracts pins or token source files changed. The archive matches canonical commit `deb2a4502eb3de0229c01134b6aa5e38d852025b` and SHA-256 `37e4caf6d0da442a2f78d00e49d57e44102dc92b4ffd626b868e0e075a26e6c7`.

From the verified Mobile worktree, the Mobile owner runs the following in PowerShell. Use Node 26 and the existing npm cache for the isolated offline install.

```powershell
$integration = 'C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo'
$worktree = 'C:/Users/acami/.codex/worktrees/veci-mob/monorepo'
Set-Location -LiteralPath $worktree
$env:EXPO_PUBLIC_API_URL = 'http://127.0.0.1:5317/api/v1'
node "$integration/scripts/veci-preflight.mjs" codex/veci-mob-001 apps/mobile 0.7.0 "--worktree=$worktree" --clean --local-mobile
if ($LASTEXITCODE -ne 0 -or (git rev-parse HEAD) -ne '0f41023025592e91a82922b6e724093159ae58cd') { throw 'Unexpected Mobile baseline' }
git cherry-pick 5f2cbf7a584b6dc0f546f3d7934eb36774b4ca4b
if ($LASTEXITCODE -ne 0) { throw 'Integration-owned wiring conflict' }
$archive = 'apps/mobile/vendor/veci-design-tokens-1.0.0.tgz'
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne '37e4caf6d0da442a2f78d00e49d57e44102dc92b4ffd626b868e0e075a26e6c7') { throw 'Wrong token artifact' }
npm ci --offline --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'Locked install failed' }
npm run build:contracts
if ($LASTEXITCODE -ne 0) { throw 'Workspace dependency build failed' }
Push-Location apps/mobile
try {
  node --input-type=module -e 'import { tokenVersion, getTheme } from "@veci/design-tokens/native"; if (tokenVersion !== "1.0.0" || getTheme("dark").color.canvas !== "#212721") process.exit(1)'
  if ($LASTEXITCODE -ne 0) { throw 'Wrong Mobile adapter' }
  node ../../node_modules/typescript/bin/tsc --noEmit
  if ($LASTEXITCODE -ne 0) { throw 'Mobile typecheck failed' }
} finally { Pop-Location }
```

If the baseline has advanced or the wiring conflicts, return the actual commit and diff to Integration. Dependency changes remain owned by Integration.

## Mobile implementation prompt · VECI-MOB-001

> In the registered Mobile worktree at `0f41023025592e91a82922b6e724093159ae58cd`, run the documented preflight and apply Integration commit `5f2cbf7a584b6dc0f546f3d7934eb36774b4ca4b` before editing. Move Text, Button, IconButton, Badge, Avatar, and Divider and the native theme helper into one implementation under `apps/mobile/src/shared/ui/primitives/`. Make the standalone fixture import it. Update fixture tests and Metro configuration as needed and retire the fixture-specific token extraction after the shared dependency resolves cleanly. Write within `apps/mobile/src/shared/ui/primitives/**` and `apps/mobile/fixtures/core-primitives/**`. Keep feature wrappers and the Expo Router entry intact. Add automated Badge tone/radius/static/icon coverage, Avatar image failure/source-change/stable sizing/naming coverage, and Divider geometry/meaningful/decorative coverage. Rerun app and fixture TypeScript, fixture lint, app and fixture tests, and both Android exports. Inspect the main app source map or artifact for fixture markers, and capture device evidence for real Avatar transitions and accessibility behavior. Do not migrate features or edit shared dependencies.

## Web corrective prompt · VECI-WEB-001-ISO

> Use the registered Landing worktree on `codex/veci-web-001` at `4db75cea37a4f36d795dfce1659128c3c4272f9a`. Run its clean Web preflight with a loopback API before editing. Change only `src/app/dev/primitives.html/**`, the production-isolation regression under `tests/browser/**`, and the pilot handoff documentation. Introduce a compile-time development-only import boundary for showcase code and CSS. If the production compiler still emits fixture code, use a separate development entry within the same authorization or document the precise configuration change needed from Integration. Preserve the reusable primitives and existing demo. On a clean production Webpack build, require the route to return HTTP 404 and scan generated client and server output plus manifests for fixture-specific modules, distinctive EN/DE/ES copy and embedded sample assets. Confirm the previously exposed chunk URL is unavailable and that no newly emitted public chunk serves the showcase. Rerun the existing development browser regression, scoped lint, TypeScript and full Web tests. Do not mix font adoption or feature changes into this correction.


Web worktree preflight for a clean start:

```powershell
$integration = 'C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo'
$worktree = 'C:/Users/acami/.codex/worktrees/veci-web/landing'
Set-Location -LiteralPath $worktree
$env:NEXT_PUBLIC_API_URL = 'http://127.0.0.1:5317/api/v1'
node "$integration/scripts/veci-preflight.mjs" codex/veci-web-001 . 0.7.0 "--worktree=$worktree" --clean --local-web
if ($LASTEXITCODE -ne 0 -or (git rev-parse HEAD) -ne '4db75cea37a4f36d795dfce1659128c3c4272f9a') { throw 'Unexpected Web baseline' }
```

The final Web status check found in-progress route, Next configuration and pilot documentation edits at the same committed baseline, plus an AGENTS edit. Preserve those files and coordinate with the current Web owner. On that existing checkout use a scope-aware preflight without the clean-tree flag until review of the diff. Integration must review any Next configuration change before it is included. Do not start a parallel competing edit.

Include the previously exposed `/_next/static/chunks/app/dev/primitives.html/page-6fb2ad19bc1afe46.js` in the loopback production checks. Match its unavailability with an output scan, since a different emitted hash can still expose the fixture.

## DS-002 approved asset manifest and loading

The exact static TrueType faces are pinned to [Expo Google Fonts revision 4ac945c](https://github.com/expo/google-fonts/tree/4ac945c3a0d09d9cadb81cdf4fe6f32f99760791/font-packages). The [manifest](../../assets/brand/fonts/manifest.json) records immutable source URLs and each SHA-256. Run `node assets/brand/fonts/verify.mjs` from the Integration checkout. It checks notice hashes, static format, OS/2 weight and representative EN/DE/ES glyph coverage. Chromium loaded all six exact binaries offline. Both SIL OFL 1.1 notices retain their upstream bytes. Carry the matching notice with every distributed family. No font transformation or substitution was used.

| Family | Approved files and weights |
| --- | --- |
| Bricolage Grotesque | `BricolageGrotesque_700Bold.ttf` · 700, `BricolageGrotesque_800ExtraBold.ttf` · 800 |
| Manrope | `Manrope_400Regular.ttf` · 400, `Manrope_500Medium.ttf` · 500, `Manrope_600SemiBold.ttf` · 600, `Manrope_700Bold.ttf` · 700 |

**Web loading.** For a separately authorized consumer, copy the exact static TTF files and notices into that consumer’s local font asset directory and verify the copied hashes. Declare one local `@font-face` per file with the exact family and numeric weight listed above, `font-style: normal`, `font-display: swap` and `src: url("…") format("truetype")`. Preserve the existing system fallback. Confirm the six loaded faces and long EN/DE/ES labels in the owning scope. WOFF2 conversion remains outside this checkpoint. The approved TTFs work with the verified browser loader.

**Mobile loading.** In an authorized fixture, use the existing `expo-font` `useFonts` with six literal `require` references, one per file, from the pinned monorepo paths. Register unique aliases such as `VeciManrope600` and `VeciBricolage800`. Map the typography token’s family and numeric weight to those aliases and omit additional native weight overrides on registered faces. Keep native scaling enabled and system fallback on pending or failed load. Verify Android and iOS face selection, long labels and accessibility scaling on devices. No branded fonts were activated in either app by Integration.

## Integration verification

The Mobile manifest and root lockfile match the pinned consumer baseline before the change. The scoped Integration patch applied in dry-run to the Mobile revision. Disposable offline installation resolved the archive and the Native export reported 1.0.0. TypeScript compiled an actual token and Expo font import. The Android Metro probe bundled the Native adapter and emitted exactly six TTF files. Their hashes matched the approved manifest. That export verifies packaging. App-level font loading, face selection and accessibility scaling remain device checks.

## Release gates

Web production asset isolation, Mobile consolidation and native regression acceptance, consumer branded font loading, browser screen-reader and toolbar zoom evidence, and iOS and native screen-reader evidence remain release gates. V2.2, feature migrations, and lifecycle changes are outside this authorization. Communities F1.3 and PH1-CTR-03 retain their separate governance.
