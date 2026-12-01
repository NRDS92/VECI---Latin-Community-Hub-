# Freelancer V1

## Release status

The Freelancer V1 implementation is complete locally on the `feat/freelancer-v1` branches. Contracts 0.7.0 is published and the three application repositories pass their local checks under Node 26.13.1. Production E2E and deployed integration remain unverified; local validation is not a production-readiness claim.

## Domain and visibility

Freelancer is an independent profile domain (`Freelancer` MongoDB collection), not a Business category. Profiles are created in `PENDING` moderation state and are not discoverable until an administrator approves them. Approval creates or publishes a `FREELANCER` Publication; editing an approved profile returns it to pending and removes it from public results. Public DTOs exclude owner and moderation fields; owner DTOs include them.

## Contracts

`@ndrs92/contracts` owns the Create/Update request schemas, Public/Owner DTO schemas, response schemas, category/service-mode enums and inferred TypeScript types in `src/freelancer/freelancer.schema.ts`. Update fields are optional, empty updates are rejected, nested omission preserves stored values, and nullable optional nested values explicitly clear them. Contact email is user-supplied public contact data; account email is never copied into this DTO.

`@ndrs92/contracts@0.7.0` is published. The monorepo and Mobile resolve it from the local npm workspace; Landing and Admin declare the exact `0.7.0` registry dependency and their lockfiles resolve the published tarball and integrity. ESM, CommonJS, TypeScript declarations and Freelancer schema parsing were verified from consumer installations.

## Backend API

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/v1/freelancers` | Authenticated | Create the user's pending profile |
| GET | `/api/v1/freelancers/me` | Authenticated | List owned profiles |
| GET | `/api/v1/freelancers/:id` | Authenticated owner | Retrieve owner DTO |
| PATCH | `/api/v1/freelancers/:id` | Authenticated owner | Update profile; re-enters moderation |
| GET | `/api/v1/freelancers/slug/:slug` | Public | Retrieve a published public DTO |
| GET | `/api/v1/freelancers?cityId=&category=&search=` | Public | Discover published profiles |
| GET | `/api/v1/admin/freelancers` | Admin | List profiles for moderation |
| GET | `/api/v1/admin/freelancers/pending` | Admin | List pending profiles |
| POST | `/api/v1/admin/freelancers/:id/approve` | Admin | Approve and publish |
| POST | `/api/v1/admin/freelancers/:id/reject` | Admin | Reject with reason |
| POST | `/api/v1/admin/freelancers/:id/block` | Admin | Block an approved profile |
| POST | `/api/v1/admin/freelancers/:id/restore` | Admin | Restore a blocked approved profile |

Discovery also supports `GET /api/v1/discover?type=freelancers` and includes Freelancer items in `type=all` results. The public slug resolver serves a `PublicFreelancer` entity through `/api/v1/public/content/:slug`.

## FREE resource quotas

The backend serializes resource reservations by writing a lock version to the owning User inside the same MongoDB transaction that inserts the profile. The subsequent count determines quota eligibility. Freelancer and Community have a limit of one; Business continues using its existing subscription configuration (FREE 1, BUSINESS 5, BUSINESS_PRO 20, ENTERPRISE effectively unlimited). A unique Freelancer `ownerId` index is a second concurrency safeguard. No legacy Business documents are migrated or reclassified.

MongoDB transactions require a replica set or sharded deployment. Local HTTP integration tests use `MongoMemoryReplSet`; deployment topology must be confirmed before production rollout. Existing quota counts include every persisted resource status, not just approved/public resources. Physical deletion, where supported by the domain, frees its slot; no Freelancer deletion endpoint is provided in V1.

## Events

Freelancers are deliberately absent from the Event organizer union and cannot create Events. Existing Backend authorization accepts only active, approved Business owners and active, approved Community owners/admins. The proposed two-future-event cap is not implemented.

## Clients and moderation

Landing provides create, owner listing/edit, public slug profile and Freelancer discovery. Mobile provides create/edit, owner listing, public profile and Discovery. Admin provides review, approve, reject, block and restore actions using the protected Admin API. Contact buttons use only explicitly provided public profile contact fields. No payment or automated messaging provider is integrated.

## Verification

- Validation runtime: Node 26.13.1. Contracts ESM/CJS build and tests passed; the package was verified through registry installations in Landing and Admin.
- Backend: build and Jest passed, including Community, Business and Freelancer HTTP tests against isolated MongoDB replica sets. These tests are not deployed production E2E.
- Mobile: TypeScript, Jest, lint and Android bundle export passed. Expo export does not verify a native EAS build.
- Landing: Next type generation, TypeScript, Vitest, ESLint and production build passed with the published Contracts package.
- Admin: Next type generation, TypeScript, Freelancer moderation Vitest tests, ESLint and production build passed with the published Contracts package.

Local validation uses isolated MongoDB replica-set test databases; external upload/API calls in client tests are mocked. Production E2E and deployed integration remain unverified. Confirm the deployment MongoDB supports transactions and run end-to-end testing against an isolated staging Backend before production rollout.
