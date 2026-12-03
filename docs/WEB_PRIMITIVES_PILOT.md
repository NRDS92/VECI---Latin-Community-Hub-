# VECI Web primitives pilot

Run from the registered Web worktree with its normal local tooling:

```powershell
$env:NEXT_PUBLIC_API_URL = 'http://127.0.0.1:5317/api/v1'
npm run dev -- --webpack --hostname 127.0.0.1 --port 5321
```

Open [the showcase](http://127.0.0.1:5321/dev/primitives.html?theme=light&lang=en). Choose Light/Dark and English, German or Spanish in the fixture. The dotted path bypasses locale middleware so the fixture avoids the localized auth and navigation layout. The route is registered only during development. The controls only update local fixture state.

## Token provenance

The relative dev dependency points to the byte-identical Integration archive in `vendor/`. Its version is `@veci/design-tokens@1.0.0`, canonical commit is `deb2a4502eb3de0229c01134b6aa5e38d852025b`, and SHA-256 is `37e4caf6d0da442a2f78d00e49d57e44102dc92b4ffd626b868e0e075a26e6c7`. The lockfile records its npm integrity. The fixture imports the package's `@veci/design-tokens/web.css` export and exposes Tailwind aliases. The primitives reference the generated semantic tokens.

## Component APIs

- **Text** accepts `as` (span, paragraph or h1–h6), `variant` (display, heading, body, metadata or control), heading sizes `sm|md|lg`, `tone` (default or muted), and native text attributes. The heading tag determines semantics. Metadata defaults to a span with the default text tone. Choose as="p" for a paragraph or tone="muted" for secondary copy. Metadata supplies no special HTML role.
- **Button** accepts native button props, `variant="primary|secondary|ghost"`, `size="sm|md|lg"`, `leadingIcon` and `loading`. It defaults to `type="button"`. Loading retains the visible and accessible label and focus, exposes aria-busy and aria-disabled, and cancels activation including implicit submission. The explicit disabled prop still uses native disabled. Use `type="submit"` for form submission.
- **IconButton** shares the button behavior and accepts `variant="secondary|ghost"`, `size="sm|md"`, a required localized `label`, an `icon`, and optional `pressed` for controlled toggles. The icon is decorative and the target remains at least 44 CSS pixels in both dimensions.

The approved Bricolage Grotesque and Manrope binaries are pending Integration. This fixture uses the requested token family names with system fallback. It includes no third-party font download or alternate brand font.

## Validation

- Vitest passed 123 tests across 27 files, including four primitive tests. Scoped ESLint, Next route type generation, TypeScript and the Webpack production build passed.
- A loopback production server returned HTTP 404 for the showcase. The development browser fixture passed Light and Dark rendering, Tab focus, Enter and Space, busy and disabled behavior, toggle semantics, the 44 CSS px target, en/de/es labels, 320 CSS px reflow and a 200% CSS zoom simulation.
- Browser checks used headless Chrome with outbound requests blocked. The font family declarations fell back to the system stack. Screen-reader and browser-toolbar zoom checks remain outstanding.

## V2.1B fixture and APIs

- **Badge** accepts a localized `label`, `tone="neutral|success|warning|error|info"`, `size="sm|md"` and optional decorative `icon`. It is static text with the token-defined 4px radius.
- **Avatar** accepts `src`, `initials`, `size="sm|md|lg"` and optional `loading`. Provide `label` for named image semantics or `decorative` when nearby text already conveys identity. The fallback stays within the same 32/48/64 CSS px frame through missing, loading and failed images. Images and initials are hidden from assistive technology inside the named wrapper.
- **Divider** is a horizontal `hr`. Set `decorative` to hide the rule from assistive technology. The caller supplies spacing.

The V2.1B browser regression runs with an existing Playwright installation, without adding a dependency to this repository. Start the development fixture, then point `VECI_PLAYWRIGHT_PATH` at the installed Playwright module if needed. Set `VECI_CHROME_PATH` to an existing browser executable if Playwright's browser is unavailable. Run `node tests/browser/primitives.mjs`. Optionally set `VECI_SCREENSHOT_DIR` to an existing local directory for Light and Dark captures.

### V2.1B validation results

- Vitest passed 133 tests in 28 files, including 10 new V2.1B cases. Scoped ESLint, Next.js route type generation, TypeScript, and the Webpack production build passed.
- The Chrome regression verified focus and accessible name through loading, blocked repeat clicks and implicit submissions, preserved native required validation and submitter semantics, and recovered without moving focus. It also checked both themes, all three locales, 320 CSS px reflow, token badge radius, stable Avatar fallback sizing, and accessible separator semantics.
- The built showcase returned HTTP 404. Approved font binaries remain unavailable. Browser-toolbar zoom and screen-reader speech were outside these automated checks.

## Production isolation

The original `page.tsx` was an App Router entry for every build. Its runtime `notFound()` guard controlled the page response, but Next.js had already followed the static imports and emitted the showcase JavaScript and CSS. Those assets were served directly through `/_next/static/`.

The entry now uses `page.dev.tsx`. Next.js recognizes the `dev.tsx` page extension only in the development-server phase. Production keeps the default extensions and excludes the showcase entry and its private imports during route discovery. The development URL and fixture behavior are preserved. Reusable UI primitives stay in their existing modules and remain available through normal imports.

For release verification, use a fresh Webpack production build. Check the production route manifest and output for showcase entries, then check the route and the previous JavaScript and CSS URLs against a local production server. Each should return HTTP 404.

### Isolation verification at V2.1B

| Local production request | V2.1B build | Corrected build |
| --- | --- | --- |
| `/dev/primitives.html?theme=dark&lang=de` | 404 | 404 |
| `/_next/static/chunks/app/dev/primitives.html/page-2f3cdc0bce1f3de0.js` | 200 | 404 |
| `/_next/static/css/155a3ccf85b20c9d.css` | 200 | 404 |

The showcase was the only entry removed from the production App Router manifest. All 34 other entries remained, and a scan of server and static output found no showcase route, copy, or CSS module markers. The corrected production server returned HTTP 200 for `/en/login`. The development showcase returned HTTP 200 under Webpack and Turbopack, and a Chrome interaction verified the local action counter. TypeScript, all 14 primitive tests, and the Webpack production build passed.
