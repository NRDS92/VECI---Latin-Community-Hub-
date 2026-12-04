# VECI Mobile V2.1C · Core primitives

The standalone Expo fixture uses the Integration-owned `@veci/design-tokens@1.0.0`. The canonical source commit is `deb2a4502eb3de0229c01134b6aa5e38d852025b`, the Integration checkpoint is `dbbccb9f7bb7f2e533e0a94745c5817c03dc120b`, and the tarball SHA-256 is `37e4caf6d0da442a2f78d00e49d57e44102dc92b4ffd626b868e0e075a26e6c7`. The Native adapter is resolved through `getTheme(useColorScheme())`. The approved DS-002 files arrived with the Integration wiring. The app and fixture register the approved local faces through the shared TypographyProvider. Pending or failed registration uses the platform family at the canonical weight.

## Run locally

Install the locked monorepo dependencies from the root using the Integration handoff. The fixture and app both resolve the installed workspace dependency. The fixture imports the six shared primitives from the application-owned shared UI directory.

```powershell
Set-Location apps/mobile/fixtures/core-primitives
$env:EXPO_NO_DOTENV = '1'
$env:EXPO_OFFLINE = '1'
npx --no-install expo start --localhost --port 8082
```

Open the fixture with Expo Go for SDK 54. On an Android emulator, run `adb reverse tcp:8082 tcp:8082` and open `exp://127.0.0.1:8082`. Change system appearance and text size while the fixture is open. English, Deutsch and Español update the example labels. The action counter and toggle let you verify activation. The avatar row shows a bundled image, a sustained loading state, initials, a generic fallback, and initials after a deliberately missing local image triggers the native error callback. The caption reports that error. The fixture does not need an API.

Run `npx --no-install jest --config jest.config.cjs --runInBand` from the fixture directory after the locked workspace installation. These tests inspect props sent to mocked React Native hosts in Node. They cover localized labels, busy and disabled handler prevention, toggle roles and checked values, decorative slot shielding, Text semantics, and Badge, Avatar and Divider behavior. Device evidence is recorded separately.

## Component APIs

| Component | Props and behavior |
| --- | --- |
| `Text` | Native Text props plus `variant` and `tone`. Variants are `display`, `headingLg`, `headingMd`, `headingSm`, `body`, `bodyStrong`, `metadata`, `control` and `controlStrong`. Metadata defaults to muted text with ordinary text semantics. Display and headings infer the native header role. An explicit `accessibilityRole` or `tone` takes precedence. Font scaling follows native Text. |
| `Button` | `label`, `onPress`, `variant` (`primary`, `secondary`, `ghost`), `size` (`small`, `medium`, `large`), `disabled`, `loading`, optional `accessibilityLabel`, `accessibilityHint`, `onLayout` and `testID`. Loading retains a label, exposes busy state and blocks activation. |
| `IconButton` | Required localized `accessibilityLabel`, `renderIcon(color)`, `onPress`, optional controlled `checked`, `variant`, `disabled`, `accessibilityHint`, `onLayout` and `testID`. Passing `checked` exposes the toggle role and state. The visible target is at least 48 dp Android and 44 pt iOS. The icon subtree is internally hidden on both platforms. |
| `Badge` | Required localized `label`, `tone` (`neutral`, `success`, `warning`, `error`, `info`), `size` (`sm`, `md`), and optional decorative `renderIcon(color)`. Static text scales and wraps. Uses the approved badge colors and 4-point radius. |
| `Avatar` | Optional `source` URI string or bundled asset number, `size` (`sm`, `md`, `lg`), `initials`, `loading`, `onImageError` and `accessibilityLabel`. The native loader drives the image transition. Missing or failed images show initials or a generic icon. Dimensions remain 32, 48 or 64 native layout units. A label exposes one named image. Omit it for a decorative avatar. |
| `Divider` | A horizontal native hairline with the approved divider color. An optional localized `accessibilityLabel` exposes a named separator in source reading order. An unlabeled divider is hidden from assistive technology. Pass a native style such as marginVertical to control its spacing. |

## V2.1B validation history


- Opening and final scope preflight passed. The Mobile branch started at `4b3f7d46a9228bec01e3f84887cf8498b1567911`. The 1.0.0 artifact checksum matched the Integration checkpoint.
- App TypeScript and all **35 existing application tests** passed. Fixture TypeScript, fixture lint and all **10 primitive regression tests** passed with the existing Jest setup.
- Both Android Metro exports passed. The production Android JavaScript bundle used the app's Expo Router entry and contained none of the scanned fixture markers.
- Expo Go rendered the fixture in Light and Dark and updated after a system appearance change. The screenshots show the native-loaded bundled avatar, the loading example, generic and initials fallbacks, and the missing-file fallback. The failure caption was driven by the native image error callback.
- Android's accessibility hierarchy exposed the English, German and Spanish examples, a named divider after the avatar status, the busy disabled button, and the toggle becoming checked after activation. The toggle measured **48 × 48 dp**. At a system font scale of **1.8×**, the tested metadata line grew from **53 px to 81 px**.
- Android capture recovered from an emulator System UI timeout. TalkBack spoken output and gesture navigation, iOS rendering and VoiceOver, and branded font loading were unverified at V2.1B.

[Android Light](evidence/android-light.png) · [Android Dark](evidence/android-dark.png) · [Android large text](evidence/android-large-text.png)

**Readiness decision:** Ready for fixture-only review. Native iOS, screen-reader interaction and branded typography evidence remain open for broader adoption.

## V2.1C validation

- The approved Integration commit is `5f2cbf7a584b6dc0f546f3d7934eb36774b4ca4b`. The Mobile cherry-pick is `04ebd4da256b00f4235ee44fcb52c1369906abf4`. The archive SHA-256, runtime dependency and root lock matched the approved revision. The offline locked install and Contracts build passed. Node resolved the installed Native adapter at 1.0.0.
- Node 26.13.1 passed App and fixture TypeScript, 35 application tests, 20 fixture tests, Mobile lint with 37 existing warnings and both Android Metro exports. The initial offline install used the system Node 22.20.0. The regular Expo Router export contained none of the scanned fixture markers.
- The 10 added Node cases cover Badge semantics and localized copy across tones and sizes, Avatar callbacks and stable layout, and Divider hairline, semantics and spacing.
- Android Expo Go rendered the promoted implementation in Light and Dark. A live appearance change updated the canvas. A local bundled Avatar rendered, the missing file reached the native error callback, and the Android hierarchy exposed a loading Avatar and named separator. See [Light](evidence/android-light.png) and [Dark](evidence/android-dark.png). At the Android 2.0× font setting, the metadata line grew from 53 px to 90 px. See the [large-text capture](evidence/android-large-text.png). The locale-switch and toggle interaction sequence was inconclusive in this emulator rerun. Automated prop checks passed.
- iOS rendering and isolation, VoiceOver, TalkBack speech and gestures, and branded font loading were unverified at V2.1C.

## DS-002 Mobile typography

The accepted base is `2311382f568633315c98ba4e8055b578d923b1f9`. The app and fixture mount the shared Expo Font provider once per entry. Each static alias points to one manifest-verified TTF. The native Text primitive reads the canonical family and weight. Loaded text specifies the face alias without applying a synthetic weight. Pending and failed loads retain platform text with canonical size, line height, and numeric weight. Neither entry waits for fonts before rendering.

- Bricolage Grotesque 700 serves medium and small headings. 800 serves display and large headings.
- Manrope 400 serves body and metadata, 500 strong body, 600 control, and 700 strong control.

The fixture shows Expo's registered alias count. EN, DE, and ES and both Favorite examples have stable native test IDs. The disabled example has its own localized accessible label. The fixture-only fallback probe requests a missing local font through Expo Font and shows a platform-rendered sample after rejection.

Preflight and manifest validation passed. Node 26.13.1 passed app and fixture TypeScript, 35 application tests, 24 fixture tests, and scoped lint with two existing import warnings. Both offline Android exports succeeded. The production export contained all six exact font hashes. Its bundle and source map excluded the scanned showcase markers. The new Jest assertions check all canonical role mappings and the shared pending/error fallback style.

### Android evidence

- Expo Go registered six of six approved aliases with airplane mode enabled, Wi-Fi and mobile data disabled, and only the localhost Metro connection available. The app export confirms the same assets are packaged. Runtime checks were performed in the standalone fixture.
- Native IDs verified EN → DE → ES accessible names, the active toggle off → on → off, and the separately named disabled example staying inert.
- The system switched between Light and Dark with all font aliases ready. At the Android 2.0× setting the metadata line measured 90 px, the language buttons reflowed, and the long German image status wrapped onto two lines. A stable normal-size comparison was unavailable in this run. The smallest Avatar initials were undersized in the 2.0× capture.
- The missing local TTF was rejected. The fixture rendered its fallback sample with the system font and stayed usable.
- iOS runtime and export isolation, VoiceOver and TalkBack speech and gestures, and an installed production app launch remain unverified. VM-01-MOB requires Integration verification of this revision.

[Android Light](evidence/ds002-light.png) · [Android Dark](evidence/ds002-dark.png) · [German at 2.0×](evidence/ds002-large-text.png) · [Missing-font fallback](evidence/ds002-fallback.png)
