# DS-002 Web typography validation

The Product Owner accepted VM-01 Web for local development on 2026-12-03 at `beea77197f27479e48ff2f6fe36bf9618bcacbef`. DS-002 Web and VM-02 Web are authorized in sequence. Production remains blocked.

The six static TTFs and both OFL 1.1 notices come from Integration `5f2cbf7a584b6dc0f546f3d7934eb36774b4ca4b`, upstream Expo Google Fonts `4ac945c3a0d09d9cadb81cdf4fe6f32f99760791`. Bricolage Grotesque 700/800 and Manrope 400/500/600/700 match the canonical manifest. The offline verifier confirmed weights and EN/ES/DE glyph coverage. CSS uses same-origin files, canonical token families, swap and the system fallback.

- Advisory preflight, Next type generation, TypeScript, scoped lint, 133 tests in 28 files and Webpack production build passed.
- Chrome loaded all six weights. HTTP bytes for both notices and the six fonts matched the pinned manifest. Blocking Manrope 400 left the page readable with the system fallback.
- Local password recovery rendered in EN, ES and DE in Light and Dark at 320 CSS px, including genuine Chrome 200% page zoom from a 640 px window. Tab focus on the submit button was visible. Matching German before/after screenshots cover 320 px and desktop in both themes.
- No external font request occurred in the isolated run. The existing Font Awesome script was blocked with other third-party requests. Its live downstream behavior and screen-reader testing remain outside this evidence.
- The production showcase and the former leaked chunk returned HTTP 404. Generated route, server and static outputs contained no showcase markers.
