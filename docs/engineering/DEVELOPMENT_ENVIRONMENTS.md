# Development environments

Use [development commands](../DEVELOPMENT.md) with separate working directories and per-task environment files. Worktrees share Git refs and may share ports, credentials and services through the shell. Copy values from the examples below into scoped local environments only after verifying ownership and isolation. Keep local credentials out of Git and logs.

| Service | Suggested local port |
| --- | --- |
| Backend | 5000, assign 5001+ per additional instance |
| Landing | 3000 via `npm run dev -- --port 3000` |
| Admin | 3001 via `npm run dev -- --port 3001` |
| Expo Metro | 8081 via `npm run start --workspace=mobile -- --port 8081` |

```dotenv
# Backend local example
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/veci_be_001
JWT_SECRET=
LANDING_BASE_URL=http://127.0.0.1:3000
PUBLIC_SITE_URL=http://127.0.0.1:3000
CLOUDINARY_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
RESEND_API_KEY=
EMAIL_FROM=
GOOGLE_WEB_CLIENT_ID=
```

```dotenv
# Landing/Admin, and Mobile respectively. Set port for the assigned API.
NEXT_PUBLIC_API_URL=http://127.0.0.1:5000/api/v1
EXPO_PUBLIC_API_URL=http://127.0.0.1:5000/api/v1
```

Use a dedicated local Mongo database per task or the existing MongoMemory replica-set fixtures for transactions. Use mocked uploads, email, OAuth and geocoding in automated tests. Real external flows require dedicated sandbox accounts and verified ownership. Public client environment variables are visible in builds. Android emulators may use `10.0.2.2` and physical devices need the verified dev host on the LAN. Verify effective app config and shell overrides before write flows. EAS staging shares the checked-in production API host. Isolated provider accounts and staging are unverified. Keep such checks blocked until verified.
