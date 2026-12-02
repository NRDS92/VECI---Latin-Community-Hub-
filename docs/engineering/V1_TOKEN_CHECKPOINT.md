# V1 token checkpoint for V2.1A

- Package version is `@veci/design-tokens@1.0.0`.
- Canonical source is `deb2a4502eb3de0229c01134b6aa5e38d852025b` on local `codex/veci-agent-infrastructure`.
- Artifact SHA-256 is `37e4caf6d0da442a2f78d00e49d57e44102dc92b4ffd626b868e0e075a26e6c7`.
- Reproduction was verified with Node 22.20.0 and npm 10.9.3.

## Reproduce or consume the shared artifact

Run from the Integration checkout. The command reads inputs from the named Git commit, builds and tests two isolated copies, compares generated file hashes and tarball bytes, verifies the pack list and writes the artifact once under its SHA-256.

```powershell
Set-Location -LiteralPath 'C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo/packages/design-tokens'
npm run checkpoint -- deb2a4502eb3de0229c01134b6aa5e38d852025b
```

Both consumers use the same path and verify it before any extraction. Run the following in a disposable local fixture. No dependency installation is needed for this extraction.

```powershell
$expected = '37e4caf6d0da442a2f78d00e49d57e44102dc92b4ffd626b868e0e075a26e6c7'
$artifact = 'C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo/packages/design-tokens/.artifacts/' + $expected + '/veci-design-tokens-1.0.0.tgz'
if ((Get-FileHash -LiteralPath $artifact -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) {
  throw 'VECI token checkpoint checksum mismatch'
}
$fixture = Join-Path ([IO.Path]::GetTempPath()) ('veci-pilot-' + [guid]::NewGuid().ToString('N'))
$dest = Join-Path $fixture 'node_modules/@veci/design-tokens'
[void][IO.Directory]::CreateDirectory($dest)
tar -xf $artifact -C $dest --strip-components=1
if ($LASTEXITCODE -ne 0) { throw 'VECI token extraction failed' }
```

For app fixture wiring, the consumer owner can use the same verified tarball as a local file dependency under that workstream's dependency authorization. Keep machine-specific paths out of tracked manifests and lockfiles. The checkpoint itself changes neither consumer.

## Exact exports and verification

| Import | Target |
| --- | --- |
| `@veci/design-tokens` | `./dist/native.mjs` |
| `@veci/design-tokens/native` | `./dist/native.mjs` |
| `@veci/design-tokens/web.css` | `./dist/web.css` |

The archive includes those adapters, the adjacent `dist/native.d.mts`, `package.json` and `README.md`. Both clean runs passed all five tests and produced byte-identical archives. A separate extraction resolved both ESM paths and read the stylesheet through its exact package export.

## Font asset status

The approved family names are Bricolage Grotesque and Manrope. Both upstream distributions use SIL OFL 1.1. No pinned VECI binaries were found in the inspected source or package, so this artifact ships only family names and metrics. For distribution, record upstream revision, exact file and checksum per family and platform. Bundle each matching copyright notice and OFL text. Keep font files under OFL, check any Reserved Font Name conditions before subsetting or format conversion, and do not sell the font separately. Use platform fallbacks in the first component fixture and defer branded typography sign-off until the exact assets, loading and localization are verified.

- [Bricolage Grotesque assets](https://github.com/google/fonts/tree/main/ofl/bricolagegrotesque) and [license](https://raw.githubusercontent.com/google/fonts/main/ofl/bricolagegrotesque/OFL.txt).
- [Manrope assets](https://github.com/google/fonts/tree/main/ofl/manrope) and [license](https://raw.githubusercontent.com/google/fonts/main/ofl/manrope/OFL.txt).

## Web handoff · VECI-WEB-001

Verify and consume the shared SHA-256 artifact. Import `@veci/design-tokens/web.css` in the fixture stylesheet and set `data-veci-theme` on its root. Begin Text, Button and IconButton in the isolated fixture. Verify Light and Dark rendering, native keyboard behavior, focus-visible, busy and disabled behavior, plus 320px reflow. Preserve feature wrappers and keep Home and Discover outside scope. Record artifact SHA-256 with the evidence.

## Mobile handoff · VECI-MOB-001

Verify and consume the same SHA-256 artifact. Import `getTheme` from `@veci/design-tokens/native` and pass the result of `useColorScheme()`. Begin Text, Button and IconButton in the authorized development fixture. Verify Metro/TypeScript resolution, Light and Dark rendering, pressed and disabled states, scaling and screen-reader labels. Preserve feature wrappers and keep Home and Discover outside scope. Record artifact SHA-256 with the evidence.

The component fixtures can start with this token checkpoint and platform font fallbacks. Exact VECI font asset approval, consumer dependency wiring and rendered verification remain open.
