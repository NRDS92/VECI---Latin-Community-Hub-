# VECI design tokens

`@veci/design-tokens` **1.0.0** is the Integration-owned canonical source for shared visual values. Edit `tokens.json` only through Integration. The primitive palette preserves the approved brand colors. Theme roles resolve independently, and component aliases resolve to each theme's semantic colors or shared radius scale. Aliases accept references only to earlier layers, preventing cycles. V2.1 exposes primary, secondary and ghost actions, a disabled treatment, shared focus, Badge radius 4, and a distinct full-radius FilterChip. Loading is a behavior state and reuses the disabled treatment when interaction is blocked.

From this directory use `npm run build` and `npm test`. Build generates ignored files in `dist/`. Use `npm pack --dry-run --offline --ignore-scripts` to inspect the local package. When consumer adoption is authorized, build and run `npm pack --offline --ignore-scripts --pack-destination <scratch-directory>` here. Pin the resulting private artifact by version and record its hash in both consumer handoffs. This standalone package intentionally requires no root workspace, dependency or lockfile change. Package publication is a separate operation.

## Exports

| Entry | API |
| --- | --- |
| `@veci/design-tokens/web.css` | CSS custom properties with the `--veci-` prefix for foundations, theme colors and component aliases. Scoped Light, Dark and system mode. |
| `@veci/design-tokens/native` and package root | `tokenVersion`, `themes.light`, `themes.dark`, `getTheme(mode)`, and types `ThemeMode` and `DesignTheme`. A missing or null preference resolves to Light. |

## Web handoff · VECI-WEB-001

Consume the approved build as a local package artifact through the Web owner's dependency workflow. Import its stylesheet from the fixture stylesheet and opt the fixture root into `data-veci-theme="light"`, `"dark"` or `"system"`. Integrate only the required utility aliases. For example:

```css
@import "@veci/design-tokens/web.css";

@theme inline {
  --color-veci-canvas: var(--veci-color-canvas);
  --color-veci-text: var(--veci-color-text);
  --radius-veci-badge: var(--veci-component-badge-radius);
}
```

Pilot Text, Button and IconButton on an isolated fixture. Check native button semantics, busy naming and keyboard focus. Offset the ring so it contrasts against the surrounding surface. Verify both themes, forced colors, 320 CSS px reflow, long translations and font fallback before expanding. Web font assets should be approved and self-hosted with correct weights and notices. This artifact exposes family names and metrics. It carries no font binaries.

## Mobile handoff · VECI-MOB-001

Consume the same approved artifact through the Mobile owner's dependency workflow. Resolve the system appearance in the fixture:

```tsx
import { useColorScheme } from 'react-native';
import { getTheme } from '@veci/design-tokens/native';

const theme = getTheme(useColorScheme());
// theme.component.button.primary.fill
// theme.typography.body.size
```

Use numeric spacing and radius in `StyleSheet`. Treat full radius as a pill/round sentinel and map elevation geometry to native styles by platform. Register approved static fonts or verified variable files with existing Expo tooling. Map the semantic family and weight to the loaded native faces and preserve font scaling. Check Metro and TypeScript resolution, pressed and disabled feedback, touch targets, VoiceOver and TalkBack on an isolated development fixture before expanding.

Both owners preserve feature wrappers and reuse their functional icon libraries. Home and Discover remain outside this batch. The fixture handoff does not authorize installing dependencies or migrating callers. Rendered contrast, focus adjacency, font loading, native scaling and platform builds need consumer verification.
