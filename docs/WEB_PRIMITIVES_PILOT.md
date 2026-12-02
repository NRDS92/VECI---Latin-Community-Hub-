# VECI Web primitives pilot

Run from the registered Web worktree with its normal local tooling:

```powershell
$env:NEXT_PUBLIC_API_URL = 'http://127.0.0.1:5317/api/v1'
npm run dev -- --webpack --hostname 127.0.0.1 --port 5321
```

Open [the showcase](http://127.0.0.1:5321/dev/primitives.html?theme=light&lang=en). Choose Light/Dark and English, German or Spanish in the fixture. The dotted path bypasses locale middleware so the fixture avoids the localized auth and navigation layout. The page returns not found outside development. The controls only update local fixture state.

## Token provenance

The relative dev dependency points to the byte-identical Integration archive in `vendor/`. Its version is `@veci/design-tokens@1.0.0`, canonical commit is `deb2a4502eb3de0229c01134b6aa5e38d852025b`, and SHA-256 is `37e4caf6d0da442a2f78d00e49d57e44102dc92b4ffd626b868e0e075a26e6c7`. The lockfile records its npm integrity. The fixture imports the package's `@veci/design-tokens/web.css` export and exposes Tailwind aliases. The primitives reference the generated semantic tokens.

## Component APIs

- **Text** accepts `as` (span, paragraph or h1–h6), `variant` (display, heading, body, metadata or control), heading sizes `sm|md|lg`, `tone` (default or muted), and native text attributes. The heading tag determines semantics.
- **Button** accepts native button props, `variant="primary|secondary|ghost"`, `size="sm|md|lg"`, `leadingIcon` and `loading`. It defaults to `type="button"`. Loading retains the visible and accessible label, reports busy and disables activation. Use `type="submit"` for form submission.
- **IconButton** shares the button behavior and accepts `variant="secondary|ghost"`, `size="sm|md"`, a required localized `label`, an `icon`, and optional `pressed` for controlled toggles. The icon is decorative and the target remains at least 44 CSS pixels in both dimensions.

The approved Bricolage Grotesque and Manrope binaries are pending Integration. This fixture uses the requested token family names with system fallback. It includes no third-party font download or alternate brand font.

## Validation

- Vitest passed 123 tests across 27 files, including four primitive tests. Scoped ESLint, Next route type generation, TypeScript and the Webpack production build passed.
- A loopback production server returned HTTP 404 for the showcase. The development browser fixture passed Light and Dark rendering, Tab focus, Enter and Space, busy and disabled behavior, toggle semantics, the 44 CSS px target, en/de/es labels, 320 CSS px reflow and a 200% CSS zoom simulation.
- Browser checks used headless Chrome with outbound requests blocked. The font family declarations fell back to the system stack. Screen-reader and browser-toolbar zoom checks remain outstanding.
