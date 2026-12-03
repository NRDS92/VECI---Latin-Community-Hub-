# VM-02 Web buttons and controls validation

Local baseline `c80011895c6d4841c5a738f2a3fad9d85c7724a5` on `codex/veci-web-001`. DS-002 passed before this batch started. The token source is the existing `@veci/design-tokens@1.0.0` Web adapter.

This pass covers the password recovery and password reset submit buttons and the recovery email field. The forms reuse the existing Button primitive and retain native submit and disabled semantics, localized labels, validation, handlers and payloads. Reset uses an inset keyboard focus ring to stay visible on its existing light form surface in either mode.

- Advisory preflight, Next type generation, TypeScript, scoped ESLint, all 133 tests in 28 files, and the Webpack production build passed. Existing password tests exercise validation, server responses and submission behavior.
- Chrome verified EN, ES and DE on both routes in Light and Dark at 320 CSS px. Submit controls measured at least 44 CSS px high. The Spanish and German reset labels wrapped within the control. Chrome 200% page zoom passed on password recovery in all six locale/theme combinations.
- The submit buttons showed distinct default, hover, pressed and keyboard focus states. Measured default label contrast was 6.05:1 in Light and 9.88:1 in Dark. Space toggled password visibility and restored masking.
- Native required-email validation prevented an empty submission. Enter submitted a normalized fixture email once. A second activation during a held response was blocked and the generic success status appeared after releasing the response. The POST was intercepted in Chrome. No server mutation was exercised.
- Production returned 404 for the showcase and the former leaked chunk. The generated static, route and server files had no showcase markers.
- Matching German before/after screenshots use the same local-only route setup, Light and Dark, 320 px and desktop. The artifact names start with `vm02-before-` and `vm02-after-`. The loading-state capture is `vm02-after-loading.png`.

Screen-reader sessions, full product-wide control migration and integrated release verification remain open. Production remains blocked.

## VM-02 priority surfaces

The follow-up extends the recovery slice to Home's primary action and carousel arrows, Discover's native date/category controls and content selection, the shared sign-in and mobile menu actions, and sign-in, registration, password change, and profile actions. The Event, Business, Community and Freelancer forms use the existing Button primitive for their submit action. The forms retain their fields, validation, handlers, payloads, and native disabled conditions. Link destinations, motion wrappers, and the distinction between static badges and interactive filters are preserved.

Chrome compared 12 Home and Discover scenes across EN, ES and DE, Light and Dark, and 320 and 1440 CSS px. No scene had horizontal overflow. The responsive menu and carousel controls retained their desktop and mobile visibility. The date focus outline remained visible. Escape restored city-filter focus. Captured filter queries and navigation destinations matched the previous revision. A synthetic read-only auth response verified the profile image action and change-password link without a server mutation.

TypeScript, 133 tests, and the production Webpack build passed. Scoped ESLint reported 15 warnings and zero errors. The production route, previous JavaScript and CSS assets stayed HTTP 404. The output scan found no showcase markers and counted the same 34 production App Router entries. Production, protected writes, and screen-reader testing remain outside this evidence.
