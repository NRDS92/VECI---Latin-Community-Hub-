# Development

## Requirements and install

Use Node 26.x as declared in root .nvmrc and package.json, plus npm. Install at the root to resolve Backend, Landing, Admin, Mobile, Contracts and design tokens together:

~~~sh
npm ci
~~~

## Full local development

~~~sh
npm run dev
~~~

The launcher starts the Backend at `http://127.0.0.1:5000/api/v1`, Landing at `http://127.0.0.1:3000/en`, Admin at `http://127.0.0.1:3001`, and Expo Metro at `http://127.0.0.1:8081`. It creates a disposable loopback MongoDB replica set and seeds it before the Backend listens. Stop the launcher and run `npm run dev` again to reset and reseed. Each restart discards local changes and invalidates previous local sessions. The first run may download a MongoDB binary.

All fixture accounts use `LocalFixtureOnly123!` on the isolated API.

| Account | Local role |
| --- | --- |
| `visitor@example.test` | Regular user with no Community membership |
| `member@example.test` | Active Community Member |
| `owner@example.test` | Community Owner and seeded Event organizer |
| `community-admin@example.test` | Community Admin |
| `business-owner@example.test` | Owner of the published Business fixture |
| `admin@example.test` | Platform moderator |
| `submitter@example.test` | Owner of pending moderation fixtures |

The local Backend blocks external provider calls. Credential login and local writes can use the fixtures. Email delivery, Google authentication and hosted uploads require a separately isolated provider environment.

`npm run dev:backend`, `dev:web`, `dev:admin` and `dev:mobile` start individual services. Client-only commands use the local Backend. To connect authorized Android devices to the default loopback ports, run `adb reverse tcp:5000 tcp:5000` and `adb reverse tcp:8081 tcp:8081`. Use the same port when overriding `VECI_LOCAL_API_PORT` and the ADB reverse mapping.

## Read-only production preview

From PowerShell:

```powershell
$env:VECI_PREVIEW_ENABLE_P7 = '1'
npm run dev:preview
```

Open `http://127.0.0.1:3100/en`. The preview gateway serves allowlisted public GET requests through loopback port 5100. P7 activates only if public browsing and search probes succeed. The preview uses separate Next build output so it can run alongside full local development.

## Mobile commands

Mobile:

~~~sh
npm run start --workspace=mobile
~~~

Android bundle export (CI runs this from apps/mobile):

~~~sh
npx --no-install expo export --platform android
~~~

## Environment variable names

Names below are referenced in source. Do not put secret values in documentation or commit them.

| Name | Use |
| --- | --- |
| MONGO_URI | Backend database and seed/reconciliation scripts |
| PORT | Backend port, default 5000 |
| JWT_SECRET | JWT signing/verification and engagement deduplication |
| JWT_EXPIRES_IN | JWT expiry configuration |
| LANDING_BASE_URL | Validated password reset link destination |
| RESEND_API_KEY, EMAIL_FROM | Email provider and sender |
| GOOGLE_WEB_CLIENT_ID | Backend Google token verification |
| CLOUDINARY_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET | Backend uploads |
| PUBLIC_SITE_URL | Sitemap base URL |
| RENDER | When true, Backend trusts one immediate proxy hop |
| EXPO_PUBLIC_API_URL | Mobile API base URL |
| EXPO_PUBLIC_GEOAPIFY_API_KEY | Mobile location lookup |
| EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID, EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID | Mobile Google sign-in |

EAS profile environment is in apps/mobile/eas.json. The committed staging and production profiles both point to the same Render API host; do not treat that as isolated staging.

## Checks

The workspace entry points are `npm run test:all`, `npm run check:types`, `npm run check:lint`, and `npm run build:all`. Component checks can also run independently.

~~~sh
npm run build
npm run test
npm run build --workspace=@ndrs92/contracts
npm run test --workspace=@ndrs92/contracts
npm test --prefix apps/mobile -- --runInBand
npx tsc --noEmit -p apps/mobile/tsconfig.json
npm run lint --prefix apps/mobile
~~~

These scripts exist in manifests/workflow. Review individual test setup before labeling a test as database-backed or external E2E. Root CI additionally exports Android.

## Safe local work

- Confirm MONGO_URI targets an isolated database before running write tests or scripts.
- Avoid sharing tokens, reset links, credentials, API keys or environment values in logs.
- Confirm effective EAS variables before any staging write test.
- A local passing check is not evidence of provider deployment.
