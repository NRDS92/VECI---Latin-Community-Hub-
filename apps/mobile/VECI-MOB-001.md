# VECI-MOB-001 · Visual identity evolution

## Scope and evidence

This source audit covers the Expo Router app at branch **codex/veci-mob-001** in the registered **veci-mob/monorepo** worktree. The governance pin is **0b401d0679943b027b221089772849af619d5ca4**. The clean opening preflight verified the physical worktree, branch, Mobile-only write scope, Contracts **0.7.0** and the explicit loopback endpoint. The URL was used as isolated configuration for tooling and unit tests. No live service was exercised.

## V0 · Current components and visual audit

| Surface | Existing building blocks | Findings |
| --- | --- | --- |
| App shell and bottom navigation | Expo Router root Stack with headers hidden, five bottom destinations, absolute translucent bar, global sign-in Modal | Icons alone give weak first-use wayfinding. Custom protected tab buttons previously discarded default accessibility state. Content clearance varies by feature and device inset. |
| Discover | DiscoverHeader, DiscoverList, event/business/freelancer cards, city/date pickers, categories, search suggestions | Search, type, city, date and category compete above the feed. Date and city can overflow on narrow or large-text layouts. White text on orange selected chips has weak contrast. Search-state announcements and the loading/empty/error distinction need review. |
| Event detail | EventHeader, EventInfo, EventDescription, EventGoodToKnow, EventContact, EventOrganizer, EventMap and participation actions | Hero presentation is strong. Overlaid controls and bottom content clearance need device checks. Confirm readable image overlays, registration feedback and sensible screen-reader order throughout. |
| Business detail | BusinessDetail, BusinessDetailStatus, separate public/owner routes, BusinessForm and listing cards | Loading and unavailable state already have a dedicated component. Owner edit icon has a label but needs a measured target. Card metadata, contact and image fallbacks diverge from Event and Freelancer presentation. |
| Communities | Directory, detail with wall/membership actions, notifications, create/edit/manage routes | Dense inline layout, repeated spinners and alerts, and few consistent reusable page primitives. Detail hierarchy should separate public information, participation and management. Review membership and approval state presentation with Backend stabilization. |
| Freelancers | FreelancerCard, FreelancerDetail, MyFreelancersScreen and shared create/edit form | Cards expose link semantics. Form uses many plain inputs and chips with uneven touch and selection cues. Owner list uses fixed top padding. Review category/service modes, keyboard behavior and long translated values. |
| Authentication and onboarding | AuthHeader, AuthInput, AuthButton, GoogleButton, login/register/recovery screens, route and global modal entry | Cultural art is visible here. Inputs and button spacing vary between shared components and screens. Compare direct-route and modal keyboard behavior, close paths, and recovery errors at large text settings. |
| Profile and Favorites | Profile and My Events, profile edit/account actions, reused EventCard in Favorites | Profile has inset-aware padding while Favorites uses fixed top and bottom padding. Favorites has a friendly empty message but can render an empty list when a load fails. Reused cards need independent accessible favorite and detail actions. |
| Creation and editing | Event tab and edit route, BusinessForm, FreelancerFormScreen, Community create/edit/manage | Form layout, field descriptions, validation placement, image upload status and save affordances vary. Review focused-input visibility and scroll-to-error on both platforms. Keep field mapping and submission rules feature-owned. |
| Modals and transient feedback | React Native Modal, native date picker, platform Alert and inline flags | Global sign-in and Discover pickers lacked Android Back dismissal. City search lacked empty feedback. Picker/sheet conventions, focus restoration and reduced motion still need device review. |

### Visual value inventory

- **Foundations.** Mobile uses feature styles and repeated literals. Frequently used values are canvas **#0B0F1A**, surface **#121826**, alternate chip surface **#1A2233**, accent **#FF7A00**, text **#FFFFFF**, secondary **#9CA3AF**, muted **#6B7280**, and alert tint **#FCA5A5**. Border and secondary-text values vary. There is no centralized Mobile semantic token module in the audited source.
- **Type and spacing.** Screens largely use system type, headings around 22–34, body and labels around 12–16, and local font weights. Common insets are 16–20 and radii 10–16. Absolute tab placement leads to duplicated padding guesses from 40 to 120 across screens.
- **Assets and icons.** Mobile bundles country imagery for Colombia, Mexico and Peru in onboarding, with Colombia and Peru reused in authentication. The app also bundles icon, adaptive icon and splash PNGs. Ionicons, MaterialIcons and emoji coexist. The adjacent veciUi checkout contains a Web topographic component. Its rendering approach has no verified Mobile adoption path.
- **Accessibility.** Existing wins include link roles on select cards, some alert roles and safe-area hooks. Screen-reader names/selected states, keyboard visibility, controls at system text scale and contrast vary. White on the existing orange is about **2.6:1** and falls below 4.5:1 for normal text. Measure actual composites on image and translucent backgrounds.

### Priorities

| Priority | Issue | Acceptance evidence |
| --- | --- | --- |
| P1 | Safe areas and tab overlap | Reach the final actionable row and keep headers visible on compact and tall devices in both navigation modes. Use navigator bar height or normal layout flow for tab children. |
| P1 | Accessible control semantics, dismiss paths, contrast and targets | VoiceOver and TalkBack announce name, role and state. Android Back closes the active modal. Controls meet 48 dp Android and 44 pt iOS target guidance. Measure foreground/background pairs and validate large text. |
| P1 | Distinct loading, empty and failed states in Discover, Favorites and Communities | Contract-validated local fixtures exercise loading, no results and recoverable errors, with purpose-specific retry or filter actions where supported. |
| P2 | Discovery crowding and uneven detail hierarchy | At large text, users can search, filter and open the first result without clipping. Detail keeps the primary participation or contact action easy to reach. |
| P2 | Repeated form, card and page styling | Reuse components when semantics and behavior match. Cover long forms, keyboard, validation, upload progress and moderation feedback with fixtures. |
| P3 | Brand expression and motion | Reuse country imagery where context supports it, test text overlays, adopt consistent icon roles and make motion optional under reduced-motion settings. |

## V1 · Proposed direction

- Keep the dark canvas, warm orange accent and existing cultural imagery. Use dark foreground on approved orange fills once reviewed and keep semantic status colors distinct from brand emphasis. Reserve country imagery for onboarding, editorial headers or purposeful empty states. Use local, sized assets and retain image fallbacks.
- Use system type with a clear title, section heading, body and metadata hierarchy. Keep body and action text scalable, allow labels to wrap and test narrow layouts. Use 16–20 pt screen gutters already present and intentional spacing between filters, cards and sections.
- Build from feature-owned data and reusable native presentation primitives. Start with screen inset handling, state panels, labeled actions and form controls. Share card layout only where the information hierarchy matches. Keep Discover virtualized and preserve existing pagination and refresh.
- Keep the five destinations and native stack/back behavior. Explore visible tab labels with compact and large-text device testing. Place frequent filters and participation controls within easy reach. Use platform-native date and input controls. For longer secondary flows, use presentations with clear dismissal and keyboard avoidance.
- Prefer consistent, recognizable Ionicons for actions. Treat emoji and illustrations as decorative when adjacent text conveys meaning. Use visible pressed, selected and disabled states, concise inline errors, and accessible activity announcements. Use short transitions where they reinforce navigation and respect reduced motion.

## Integration handoff

For the Integration owner and Web UX workstream to review together:

| Request | Existing basis | Proposed review |
| --- | --- | --- |
| Semantic color roles | Dark canvas/surfaces, orange, muted grays and red tints are repeated | Approve canvas, surface, outline, primary/secondary text, accent foreground/background and status pairs. Test normal text and non-text contrast on both clients. |
| Type and spacing roles | Native system type, repeated gutters, gaps and radii | Approve semantic roles and a small spacing scale while allowing native font scaling and platform target sizes. |
| Shared icon and illustration guidance | Ionicons and country art on Mobile, Web topographic component in veciUi | Confirm asset provenance, intended placements, fallback behavior and whether a shared source should publish platform-specific adapters. |

The table is the handoff submission for Integration review. Registry changes and shared token decisions belong to Integration. No API payload or schema change is required. Align Community fixture states and participation language with **VECI-BE-001** before cross-client verification, using the existing Contracts 0.7.0 schemas. Align semantic roles with **VECI-WEB-001** while preserving native interaction patterns. For device acceptance, use a local mock service with schema-validated responses and a compatible development build. Validate auth gating using fixtures, and keep Google, uploads, email and location mocked.

## Implemented first batch

- The tab navigator supplies the standard accessible controls and destination titles. Existing Create Event and Profile login prompts use tab press interception. Inactive tint reuses the existing lighter muted gray.
- The global sign-in dialog can close via Android Back. City selection adds safe-area layout, a named search input, an empty result message and a larger Close target. The date dialog adds Cancel, Android Back and larger action targets. Cancel preserves the previous filter selection.
- Discover’s city/search controls have accessible names and filter controls expose selection state. Existing data fetching, routes, submissions and authorization remain as before.

See the task branch’s local commit for modified files. The change is reversible with a local revert.

## Next implementation batch

1. Establish repeatable local Android and iOS fixture runs. Capture the original baseline commit and this branch for Discover, tab navigation, city/date pickers and sign-in. Repeat with large text, screen readers and Android gesture/button navigation.
2. Roll out inset-aware page wrappers for tab content and remove fixed padding guesses in Favorites, Communities and profile entry points. Cover keyboard and scroll reachability.
3. Add a reusable loading/empty/error presentation and integrate it with Discover and Favorites first. Follow with Community directory and a reusable form row after the Community fixture review.


## Validation and screenshot evidence

- Opening preflight passed. The loopback URL was set explicitly. No production service or remote-write test was used.
- Mobile Jest passed **35 tests across 9 suites**. Existing Jest coverage exercises API adapters, helpers and related behavior without device snapshots.
- TypeScript passed with no emit. Expo lint finished with **0 errors and 37 existing warnings**.
- Android export succeeded using a physical scratch copy of the preinstalled dependencies. The initial validation junction was incompatible with Metro's file crawler.
- Before and after screenshots are unavailable. The Android emulator hit a System UI timeout, then remained on the application splash screen without a verified local Metro render. VoiceOver, TalkBack and native layouts remain unverified. No iOS device was available.
