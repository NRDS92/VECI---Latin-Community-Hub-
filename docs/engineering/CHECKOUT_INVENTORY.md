# Checkout inventory

Git metadata snapshot. Status lists tracked and non-ignored untracked paths only. Main values are local remote-tracking refs. Commands and provider boundaries for active repositories are in the workflow report.

## C:/Users/acami/Desktop/VECI

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## main...origin/main [behind 32]
 M apps/backend/src/modules/discover/discover.service.ts
 M apps/mobile/app/business/[id].tsx
 M apps/mobile/jest.config.js
 M apps/mobile/package-lock.json
 M apps/mobile/package.json
 M apps/mobile/src/api/clients.ts
 M apps/mobile/src/config/env.ts
 M apps/mobile/src/features/business/components/BusinnessCard.tsx
 M apps/mobile/src/features/discover/components/DiscoverList.tsx
 M apps/mobile/src/features/discover/hoooks/useDiscover.ts
 M apps/mobile/src/features/discover/services/discover.service.ts
 M apps/mobile/src/features/discover/types/discover.types.ts
 M apps/mobile/src/features/discover/utils/injectAds.ts
?? apps/backend/src/modules/discover/discover.http.test.ts
?? apps/mobile/app/business/public/[slug].tsx
?? apps/mobile/src/api/clients.test.ts
?? apps/mobile/src/features/business/api/publicBusiness.api.test.ts
?? apps/mobile/src/features/business/api/publicBusiness.api.ts
?? apps/mobile/src/features/business/components/BusinessDetail.tsx
?? apps/mobile/src/features/business/components/BusinessDetailStatus.tsx
git rev-parse HEAD
81a252340abfc60297ab9a2217ba37deea14a640
git rev-parse --verify refs/remotes/origin/main
73d5fa74028492a8ec2a65ed8d4ccc0f5e7f4f77
git branch --list --format=%(refname:short)
admin/business
atchitectureUpdate/sharedContacts
businesbuilder/schedule
businessmodel/schedule
checkpoint/attached/events
chore/contracts-release-0.2.0
chore/contracts-release-0.4.0
codex/business-lifecycle-phase2-integration
codex/community-v1-e2e
codex/community-v1-integration
codex/community-v1-integration-authorfix
codex/mobile-phase1-ci
dev
discover/unification
error/handling
event/model/slug
eventslug/public
feat/backend-discover-canonical-slug
feat/business-lifecycle-phase2-backend
feat/business-lifecycle-phase2-mobile
feat/business-shared-contracts
feat/discover-business-filter
feat/events-official-business
feat/favorites-system
feat/freelancer-v1
feat/infinite-scroll-discover
feat/mobile-business-phase-1
feat/react-query-and-create-event-flow
feat/testing-and-ci
featur/BusinessesService/slug
feature/admin
feature/admin-RejectEvent
feature/admingAuth
feature/auth-system
feature/business
feature/business-form-improvements
feature/business-ui-improvements
feature/businessPipeLine
feature/discover-business-email
feature/discover-search-filters
feature/event-analytics-tracking
feature/event-date-ui
feature/event-improvements
feature/event-map-fixand-business-ui
feature/event-user-context-attend-fix
feature/eventLandingPage
feature/frontend-setup
feature/google-login-frontend-completed
feature/landing-page
feature/onboarding
feature/publicDiscovery
feature/publicInfoReturned
feature/rejectEvent-ByAdmin
feature/reset-password
feature/reset-pasword-backend
feature/reset-pasword-flow
feature/signup-Google
feature/slug
feature/sponsored-events
feature/update/discoveryPipeline/business
feature/user-profile
feature/userPlan-businessRate
featureAdmin/refactored
fix-confirmationEmail
fix-frontend-link
fix/admin-routes
fix/adminRoutesImport
fix/clgToDebugg
fix/contracts-clean-build
fix/events-validation-and-types
fix/google-provider-library
fix/google-signin-method
fix/mobile-google-auth
fix/profile-upload-img
fix/register-login
fix/render-typescript-config
fixingResolver
main
packages/unifocation
slug/events/update
stting-onboarding
test/attached/events
update/AdminAuth
update/addRoutingTodiscovery
update/admin-new-endpoints
update/adminAprove
update/auth/typingJwt
update/businessmodel
update/businesvalidationdata
update/clgToDebuggAproveEvent
update/discover
update/event-model
update/events/price/pdf/links
update/featureAdmin/refactored
update/gdpr
update/moderationSystem
update/publicContent/Events
update/publicContent/locationContract
update/publicContent/siximages
update/publicbusinnesdto
update/publicpage
update/readme
update/temporal-userID
update/uploadProfileImg
update/uploadService
update/usersPipeLine/contractunification
updatecontract/publicContent
verification/email/update
git worktree list
C:/Users/acami/Desktop/VECI                                                                         81a2523 [main]
C:/Users/acami/.codex/worktrees/business-phase2-backend/VECI                                        55683b7 [feat/business-lifecycle-phase2-backend]
C:/Users/acami/.codex/worktrees/business-phase2-mobile/VECI                                         55683b7 [feat/business-lifecycle-phase2-mobile]
C:/Users/acami/.codex/worktrees/business-phase2-monorepo/VECI                                       94344a4 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-lifecycle-monorepo/business-lifecycle-phase2-integration  ecabadd [codex/community-v1-integration]
C:/Users/acami/.codex/worktrees/contracts-040-pr/VECI                                               73d5fa7 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/mobile-phase1-ci                                                    a05f0d1 [codex/mobile-phase1-ci]
C:/Users/acami/AppData/Local/Temp/veci-ci-expo-clean-bc23d98a36344c73a86f48bb16db7f38               2e4786e (detached HEAD)
C:/Users/acami/AppData/Local/Temp/veci-community-authorfix-836df345b0f9460da07018bbb90622a6         f039d00 [codex/community-v1-integration-authorfix]
C:/Users/acami/AppData/Local/Temp/veci-contracts-publish-050-ae81c5d779b94078bcba3e0aa0ccf94b       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-lifecycle-phase2-integration                           1cc26b6 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/community-v1-e2e                                                8147175 [codex/community-v1-e2e]
C:/Users/acami/Desktop/VECI-backend-discovery-candidate                                             b37f792 [feat/backend-discover-canonical-slug]
C:/Users/acami/Desktop/VECI-contracts-release                                                       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI-mobile-business-phase-1                                                 94344a4 [feat/mobile-business-phase-1]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
apps/mobile/package-lock.json
package-lock.json
~~~

## C:/Users/acami/Desktop/VECI-backend-discovery-candidate

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## feat/backend-discover-canonical-slug...origin/feat/backend-discover-canonical-slug
git rev-parse HEAD
b37f7926cc92d26bd0e1749c8ddf15375f999a1c
git rev-parse --verify refs/remotes/origin/main
73d5fa74028492a8ec2a65ed8d4ccc0f5e7f4f77
git branch --list --format=%(refname:short)
admin/business
atchitectureUpdate/sharedContacts
businesbuilder/schedule
businessmodel/schedule
checkpoint/attached/events
chore/contracts-release-0.2.0
chore/contracts-release-0.4.0
codex/business-lifecycle-phase2-integration
codex/community-v1-e2e
codex/community-v1-integration
codex/community-v1-integration-authorfix
codex/mobile-phase1-ci
dev
discover/unification
error/handling
event/model/slug
eventslug/public
feat/backend-discover-canonical-slug
feat/business-lifecycle-phase2-backend
feat/business-lifecycle-phase2-mobile
feat/business-shared-contracts
feat/discover-business-filter
feat/events-official-business
feat/favorites-system
feat/freelancer-v1
feat/infinite-scroll-discover
feat/mobile-business-phase-1
feat/react-query-and-create-event-flow
feat/testing-and-ci
featur/BusinessesService/slug
feature/admin
feature/admin-RejectEvent
feature/admingAuth
feature/auth-system
feature/business
feature/business-form-improvements
feature/business-ui-improvements
feature/businessPipeLine
feature/discover-business-email
feature/discover-search-filters
feature/event-analytics-tracking
feature/event-date-ui
feature/event-improvements
feature/event-map-fixand-business-ui
feature/event-user-context-attend-fix
feature/eventLandingPage
feature/frontend-setup
feature/google-login-frontend-completed
feature/landing-page
feature/onboarding
feature/publicDiscovery
feature/publicInfoReturned
feature/rejectEvent-ByAdmin
feature/reset-password
feature/reset-pasword-backend
feature/reset-pasword-flow
feature/signup-Google
feature/slug
feature/sponsored-events
feature/update/discoveryPipeline/business
feature/user-profile
feature/userPlan-businessRate
featureAdmin/refactored
fix-confirmationEmail
fix-frontend-link
fix/admin-routes
fix/adminRoutesImport
fix/clgToDebugg
fix/contracts-clean-build
fix/events-validation-and-types
fix/google-provider-library
fix/google-signin-method
fix/mobile-google-auth
fix/profile-upload-img
fix/register-login
fix/render-typescript-config
fixingResolver
main
packages/unifocation
slug/events/update
stting-onboarding
test/attached/events
update/AdminAuth
update/addRoutingTodiscovery
update/admin-new-endpoints
update/adminAprove
update/auth/typingJwt
update/businessmodel
update/businesvalidationdata
update/clgToDebuggAproveEvent
update/discover
update/event-model
update/events/price/pdf/links
update/featureAdmin/refactored
update/gdpr
update/moderationSystem
update/publicContent/Events
update/publicContent/locationContract
update/publicContent/siximages
update/publicbusinnesdto
update/publicpage
update/readme
update/temporal-userID
update/uploadProfileImg
update/uploadService
update/usersPipeLine/contractunification
updatecontract/publicContent
verification/email/update
git worktree list
C:/Users/acami/Desktop/VECI                                                                         81a2523 [main]
C:/Users/acami/.codex/worktrees/business-phase2-backend/VECI                                        55683b7 [feat/business-lifecycle-phase2-backend]
C:/Users/acami/.codex/worktrees/business-phase2-mobile/VECI                                         55683b7 [feat/business-lifecycle-phase2-mobile]
C:/Users/acami/.codex/worktrees/business-phase2-monorepo/VECI                                       94344a4 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-lifecycle-monorepo/business-lifecycle-phase2-integration  ecabadd [codex/community-v1-integration]
C:/Users/acami/.codex/worktrees/contracts-040-pr/VECI                                               73d5fa7 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/mobile-phase1-ci                                                    a05f0d1 [codex/mobile-phase1-ci]
C:/Users/acami/AppData/Local/Temp/veci-ci-expo-clean-bc23d98a36344c73a86f48bb16db7f38               2e4786e (detached HEAD)
C:/Users/acami/AppData/Local/Temp/veci-community-authorfix-836df345b0f9460da07018bbb90622a6         f039d00 [codex/community-v1-integration-authorfix]
C:/Users/acami/AppData/Local/Temp/veci-contracts-publish-050-ae81c5d779b94078bcba3e0aa0ccf94b       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-lifecycle-phase2-integration                           1cc26b6 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/community-v1-e2e                                                8147175 [codex/community-v1-e2e]
C:/Users/acami/Desktop/VECI-backend-discovery-candidate                                             b37f792 [feat/backend-discover-canonical-slug]
C:/Users/acami/Desktop/VECI-contracts-release                                                       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI-mobile-business-phase-1                                                 94344a4 [feat/mobile-business-phase-1]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
apps/mobile/package-lock.json
package-lock.json
~~~

## C:/Users/acami/Desktop/VECI-contracts-release

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## HEAD (no branch)
git rev-parse HEAD
098cf0174ab4d6fbe4003067bac40ec1ad20fa3e
git rev-parse --verify refs/remotes/origin/main
73d5fa74028492a8ec2a65ed8d4ccc0f5e7f4f77
git branch --list --format=%(refname:short)
(no branch)
admin/business
atchitectureUpdate/sharedContacts
businesbuilder/schedule
businessmodel/schedule
checkpoint/attached/events
chore/contracts-release-0.2.0
chore/contracts-release-0.4.0
codex/business-lifecycle-phase2-integration
codex/community-v1-e2e
codex/community-v1-integration
codex/community-v1-integration-authorfix
codex/mobile-phase1-ci
dev
discover/unification
error/handling
event/model/slug
eventslug/public
feat/backend-discover-canonical-slug
feat/business-lifecycle-phase2-backend
feat/business-lifecycle-phase2-mobile
feat/business-shared-contracts
feat/discover-business-filter
feat/events-official-business
feat/favorites-system
feat/freelancer-v1
feat/infinite-scroll-discover
feat/mobile-business-phase-1
feat/react-query-and-create-event-flow
feat/testing-and-ci
featur/BusinessesService/slug
feature/admin
feature/admin-RejectEvent
feature/admingAuth
feature/auth-system
feature/business
feature/business-form-improvements
feature/business-ui-improvements
feature/businessPipeLine
feature/discover-business-email
feature/discover-search-filters
feature/event-analytics-tracking
feature/event-date-ui
feature/event-improvements
feature/event-map-fixand-business-ui
feature/event-user-context-attend-fix
feature/eventLandingPage
feature/frontend-setup
feature/google-login-frontend-completed
feature/landing-page
feature/onboarding
feature/publicDiscovery
feature/publicInfoReturned
feature/rejectEvent-ByAdmin
feature/reset-password
feature/reset-pasword-backend
feature/reset-pasword-flow
feature/signup-Google
feature/slug
feature/sponsored-events
feature/update/discoveryPipeline/business
feature/user-profile
feature/userPlan-businessRate
featureAdmin/refactored
fix-confirmationEmail
fix-frontend-link
fix/admin-routes
fix/adminRoutesImport
fix/clgToDebugg
fix/contracts-clean-build
fix/events-validation-and-types
fix/google-provider-library
fix/google-signin-method
fix/mobile-google-auth
fix/profile-upload-img
fix/register-login
fix/render-typescript-config
fixingResolver
main
packages/unifocation
slug/events/update
stting-onboarding
test/attached/events
update/AdminAuth
update/addRoutingTodiscovery
update/admin-new-endpoints
update/adminAprove
update/auth/typingJwt
update/businessmodel
update/businesvalidationdata
update/clgToDebuggAproveEvent
update/discover
update/event-model
update/events/price/pdf/links
update/featureAdmin/refactored
update/gdpr
update/moderationSystem
update/publicContent/Events
update/publicContent/locationContract
update/publicContent/siximages
update/publicbusinnesdto
update/publicpage
update/readme
update/temporal-userID
update/uploadProfileImg
update/uploadService
update/usersPipeLine/contractunification
updatecontract/publicContent
verification/email/update
git worktree list
C:/Users/acami/Desktop/VECI                                                                         81a2523 [main]
C:/Users/acami/.codex/worktrees/business-phase2-backend/VECI                                        55683b7 [feat/business-lifecycle-phase2-backend]
C:/Users/acami/.codex/worktrees/business-phase2-mobile/VECI                                         55683b7 [feat/business-lifecycle-phase2-mobile]
C:/Users/acami/.codex/worktrees/business-phase2-monorepo/VECI                                       94344a4 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-lifecycle-monorepo/business-lifecycle-phase2-integration  ecabadd [codex/community-v1-integration]
C:/Users/acami/.codex/worktrees/contracts-040-pr/VECI                                               73d5fa7 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/mobile-phase1-ci                                                    a05f0d1 [codex/mobile-phase1-ci]
C:/Users/acami/AppData/Local/Temp/veci-ci-expo-clean-bc23d98a36344c73a86f48bb16db7f38               2e4786e (detached HEAD)
C:/Users/acami/AppData/Local/Temp/veci-community-authorfix-836df345b0f9460da07018bbb90622a6         f039d00 [codex/community-v1-integration-authorfix]
C:/Users/acami/AppData/Local/Temp/veci-contracts-publish-050-ae81c5d779b94078bcba3e0aa0ccf94b       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-lifecycle-phase2-integration                           1cc26b6 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/community-v1-e2e                                                8147175 [codex/community-v1-e2e]
C:/Users/acami/Desktop/VECI-backend-discovery-candidate                                             b37f792 [feat/backend-discover-canonical-slug]
C:/Users/acami/Desktop/VECI-contracts-release                                                       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI-mobile-business-phase-1                                                 94344a4 [feat/mobile-business-phase-1]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
package-lock.json
~~~

## C:/Users/acami/Desktop/VECI-mobile-business-phase-1

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## feat/mobile-business-phase-1
git rev-parse HEAD
94344a4b15c92afa80a1222d4c6b5cb18badb43c
git rev-parse --verify refs/remotes/origin/main
73d5fa74028492a8ec2a65ed8d4ccc0f5e7f4f77
git branch --list --format=%(refname:short)
admin/business
atchitectureUpdate/sharedContacts
businesbuilder/schedule
businessmodel/schedule
checkpoint/attached/events
chore/contracts-release-0.2.0
chore/contracts-release-0.4.0
codex/business-lifecycle-phase2-integration
codex/community-v1-e2e
codex/community-v1-integration
codex/community-v1-integration-authorfix
codex/mobile-phase1-ci
dev
discover/unification
error/handling
event/model/slug
eventslug/public
feat/backend-discover-canonical-slug
feat/business-lifecycle-phase2-backend
feat/business-lifecycle-phase2-mobile
feat/business-shared-contracts
feat/discover-business-filter
feat/events-official-business
feat/favorites-system
feat/freelancer-v1
feat/infinite-scroll-discover
feat/mobile-business-phase-1
feat/react-query-and-create-event-flow
feat/testing-and-ci
featur/BusinessesService/slug
feature/admin
feature/admin-RejectEvent
feature/admingAuth
feature/auth-system
feature/business
feature/business-form-improvements
feature/business-ui-improvements
feature/businessPipeLine
feature/discover-business-email
feature/discover-search-filters
feature/event-analytics-tracking
feature/event-date-ui
feature/event-improvements
feature/event-map-fixand-business-ui
feature/event-user-context-attend-fix
feature/eventLandingPage
feature/frontend-setup
feature/google-login-frontend-completed
feature/landing-page
feature/onboarding
feature/publicDiscovery
feature/publicInfoReturned
feature/rejectEvent-ByAdmin
feature/reset-password
feature/reset-pasword-backend
feature/reset-pasword-flow
feature/signup-Google
feature/slug
feature/sponsored-events
feature/update/discoveryPipeline/business
feature/user-profile
feature/userPlan-businessRate
featureAdmin/refactored
fix-confirmationEmail
fix-frontend-link
fix/admin-routes
fix/adminRoutesImport
fix/clgToDebugg
fix/contracts-clean-build
fix/events-validation-and-types
fix/google-provider-library
fix/google-signin-method
fix/mobile-google-auth
fix/profile-upload-img
fix/register-login
fix/render-typescript-config
fixingResolver
main
packages/unifocation
slug/events/update
stting-onboarding
test/attached/events
update/AdminAuth
update/addRoutingTodiscovery
update/admin-new-endpoints
update/adminAprove
update/auth/typingJwt
update/businessmodel
update/businesvalidationdata
update/clgToDebuggAproveEvent
update/discover
update/event-model
update/events/price/pdf/links
update/featureAdmin/refactored
update/gdpr
update/moderationSystem
update/publicContent/Events
update/publicContent/locationContract
update/publicContent/siximages
update/publicbusinnesdto
update/publicpage
update/readme
update/temporal-userID
update/uploadProfileImg
update/uploadService
update/usersPipeLine/contractunification
updatecontract/publicContent
verification/email/update
git worktree list
C:/Users/acami/Desktop/VECI                                                                         81a2523 [main]
C:/Users/acami/.codex/worktrees/business-phase2-backend/VECI                                        55683b7 [feat/business-lifecycle-phase2-backend]
C:/Users/acami/.codex/worktrees/business-phase2-mobile/VECI                                         55683b7 [feat/business-lifecycle-phase2-mobile]
C:/Users/acami/.codex/worktrees/business-phase2-monorepo/VECI                                       94344a4 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-lifecycle-monorepo/business-lifecycle-phase2-integration  ecabadd [codex/community-v1-integration]
C:/Users/acami/.codex/worktrees/contracts-040-pr/VECI                                               73d5fa7 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/mobile-phase1-ci                                                    a05f0d1 [codex/mobile-phase1-ci]
C:/Users/acami/AppData/Local/Temp/veci-ci-expo-clean-bc23d98a36344c73a86f48bb16db7f38               2e4786e (detached HEAD)
C:/Users/acami/AppData/Local/Temp/veci-community-authorfix-836df345b0f9460da07018bbb90622a6         f039d00 [codex/community-v1-integration-authorfix]
C:/Users/acami/AppData/Local/Temp/veci-contracts-publish-050-ae81c5d779b94078bcba3e0aa0ccf94b       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-lifecycle-phase2-integration                           1cc26b6 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/community-v1-e2e                                                8147175 [codex/community-v1-e2e]
C:/Users/acami/Desktop/VECI-backend-discovery-candidate                                             b37f792 [feat/backend-discover-canonical-slug]
C:/Users/acami/Desktop/VECI-contracts-release                                                       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI-mobile-business-phase-1                                                 94344a4 [feat/mobile-business-phase-1]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
apps/mobile/package-lock.json
package-lock.json
~~~

## C:/Users/acami/Desktop/veciUi

~~~text
git remote get-url origin
error: No such remote 'origin'
git status --short --branch --untracked-files=all
## main
 M package-lock.json
 M package.json
 M src/index.ts
 M src/main.tsx
?? src/assets/topographic-dark.svg
?? src/assets/topographic-light.svg
?? src/assets/topographicBackgroundAssets.ts
?? src/assets/topographicFlowPaths.ts
?? src/components/backgrounds/TopographicBackground/README.md
?? src/components/backgrounds/TopographicBackground/TopographicBackground.module.css
?? src/components/backgrounds/TopographicBackground/TopographicBackground.stories.module.css
?? src/components/backgrounds/TopographicBackground/TopographicBackground.stories.tsx
?? src/components/backgrounds/TopographicBackground/TopographicBackground.test.tsx
?? src/components/backgrounds/TopographicBackground/TopographicBackground.tsx
?? src/components/backgrounds/TopographicBackground/TopographicFlow/TopographicFlow.module.css
?? src/components/backgrounds/TopographicBackground/TopographicFlow/TopographicFlow.tsx
?? src/components/backgrounds/TopographicBackground/index.ts
?? src/components/backgrounds/index.ts
?? src/tokens/topographic.css
?? src/tokens/topographicMotion.ts
git rev-parse HEAD
47f8236b569e2f3bbcca1f0adf9eff323b57fa2d
git rev-parse --verify refs/remotes/origin/main
fatal: Needed a single revision
git branch --list --format=%(refname:short)
main
git worktree list
C:/Users/acami/Desktop/veciUi  47f8236 [main]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\business-phase2-backend\VECI

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## feat/business-lifecycle-phase2-backend
 M apps/backend/src/modules/business/business.builder.ts
 M apps/backend/src/modules/business/business.http.test.ts
 M apps/backend/src/modules/business/business.persistence.test.ts
 M apps/backend/src/modules/business/business.service.test.ts
 M apps/backend/src/modules/business/business.service.ts
git rev-parse HEAD
55683b7b3a36390300fee31a1e03274bcddd5955
git rev-parse --verify refs/remotes/origin/main
73d5fa74028492a8ec2a65ed8d4ccc0f5e7f4f77
git branch --list --format=%(refname:short)
admin/business
atchitectureUpdate/sharedContacts
businesbuilder/schedule
businessmodel/schedule
checkpoint/attached/events
chore/contracts-release-0.2.0
chore/contracts-release-0.4.0
codex/business-lifecycle-phase2-integration
codex/community-v1-e2e
codex/community-v1-integration
codex/community-v1-integration-authorfix
codex/mobile-phase1-ci
dev
discover/unification
error/handling
event/model/slug
eventslug/public
feat/backend-discover-canonical-slug
feat/business-lifecycle-phase2-backend
feat/business-lifecycle-phase2-mobile
feat/business-shared-contracts
feat/discover-business-filter
feat/events-official-business
feat/favorites-system
feat/freelancer-v1
feat/infinite-scroll-discover
feat/mobile-business-phase-1
feat/react-query-and-create-event-flow
feat/testing-and-ci
featur/BusinessesService/slug
feature/admin
feature/admin-RejectEvent
feature/admingAuth
feature/auth-system
feature/business
feature/business-form-improvements
feature/business-ui-improvements
feature/businessPipeLine
feature/discover-business-email
feature/discover-search-filters
feature/event-analytics-tracking
feature/event-date-ui
feature/event-improvements
feature/event-map-fixand-business-ui
feature/event-user-context-attend-fix
feature/eventLandingPage
feature/frontend-setup
feature/google-login-frontend-completed
feature/landing-page
feature/onboarding
feature/publicDiscovery
feature/publicInfoReturned
feature/rejectEvent-ByAdmin
feature/reset-password
feature/reset-pasword-backend
feature/reset-pasword-flow
feature/signup-Google
feature/slug
feature/sponsored-events
feature/update/discoveryPipeline/business
feature/user-profile
feature/userPlan-businessRate
featureAdmin/refactored
fix-confirmationEmail
fix-frontend-link
fix/admin-routes
fix/adminRoutesImport
fix/clgToDebugg
fix/contracts-clean-build
fix/events-validation-and-types
fix/google-provider-library
fix/google-signin-method
fix/mobile-google-auth
fix/profile-upload-img
fix/register-login
fix/render-typescript-config
fixingResolver
main
packages/unifocation
slug/events/update
stting-onboarding
test/attached/events
update/AdminAuth
update/addRoutingTodiscovery
update/admin-new-endpoints
update/adminAprove
update/auth/typingJwt
update/businessmodel
update/businesvalidationdata
update/clgToDebuggAproveEvent
update/discover
update/event-model
update/events/price/pdf/links
update/featureAdmin/refactored
update/gdpr
update/moderationSystem
update/publicContent/Events
update/publicContent/locationContract
update/publicContent/siximages
update/publicbusinnesdto
update/publicpage
update/readme
update/temporal-userID
update/uploadProfileImg
update/uploadService
update/usersPipeLine/contractunification
updatecontract/publicContent
verification/email/update
git worktree list
C:/Users/acami/Desktop/VECI                                                                         81a2523 [main]
C:/Users/acami/.codex/worktrees/business-phase2-backend/VECI                                        55683b7 [feat/business-lifecycle-phase2-backend]
C:/Users/acami/.codex/worktrees/business-phase2-mobile/VECI                                         55683b7 [feat/business-lifecycle-phase2-mobile]
C:/Users/acami/.codex/worktrees/business-phase2-monorepo/VECI                                       94344a4 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-lifecycle-monorepo/business-lifecycle-phase2-integration  ecabadd [codex/community-v1-integration]
C:/Users/acami/.codex/worktrees/contracts-040-pr/VECI                                               73d5fa7 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/mobile-phase1-ci                                                    a05f0d1 [codex/mobile-phase1-ci]
C:/Users/acami/AppData/Local/Temp/veci-ci-expo-clean-bc23d98a36344c73a86f48bb16db7f38               2e4786e (detached HEAD)
C:/Users/acami/AppData/Local/Temp/veci-community-authorfix-836df345b0f9460da07018bbb90622a6         f039d00 [codex/community-v1-integration-authorfix]
C:/Users/acami/AppData/Local/Temp/veci-contracts-publish-050-ae81c5d779b94078bcba3e0aa0ccf94b       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-lifecycle-phase2-integration                           1cc26b6 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/community-v1-e2e                                                8147175 [codex/community-v1-e2e]
C:/Users/acami/Desktop/VECI-backend-discovery-candidate                                             b37f792 [feat/backend-discover-canonical-slug]
C:/Users/acami/Desktop/VECI-contracts-release                                                       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI-mobile-business-phase-1                                                 94344a4 [feat/mobile-business-phase-1]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
apps/mobile/package-lock.json
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\business-phase2-landing-8000\veci-landing

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## feat/business-lifecycle-phase2-landing
 M src/app/[locale]/business/[slug]/page.tsx
 M src/components/business/businessPublicPage/BusinessPricing.tsx
 M src/test/business-detail-display.test.tsx
git rev-parse HEAD
20a8596a8ceee996416ccf3c3d0bd02d3e85db7c
git rev-parse --verify refs/remotes/origin/main
8f749f035e36d1fc24bbdbd5af7938100466fae6
git branch --list --format=%(refname:short)
add/footer
add/privacy
admin/business
admin/businessPage
analytics
backup/main-before-github-sync
chore/add-pull-request-template
chore/setup-dependabot
ci/checkpoint
codex/business-lifecycle-phase2-integration
codex/community-v1-landing
codex/community-v1-node26
codex/fix-business-location-edit
dicovery/events/business
dicovery/unification
docs/add-security-policy
feat/business-lifecycle-phase2-landing
feat/freelancer-deletion
feature/Seo
feature/admin
feature/adminBuild
feature/adminDashboard
feature/analytics/layout
feature/auth
feature/create/event
feature/discovery
feature/favoritespage
feature/languages
feature/locationMap/business
feature/locationMap/events
feature/publicContent/business
feature/publicContent/events
feature/reset-password
feature/ressetPasword-completed
feature/seurePages/profilePage
feture/reset-password-fixed
fix/adminDashboard
frontend/ci
image/fixing
lenguage/components
main
master
multilenguage/login
my/business/events
privacydatapolicy
pubkicbusinnes/newfields
svgErrors
svgErrors-integrated
testing/logingForm
update/authTypes
update/businesform/toasting
update/businespage
update/business/events/mainpage
update/dicovery/layout
update/discoveryfilter
update/featureCreate/business
update/language/business/events
update/location/businessform
update/publiccontent/events
update/ux
upfate/adminMigration
git worktree list
C:/Users/acami/Desktop/VECI Landing/veci-landing                                      f2e2df5 [svgErrors-integrated]
C:/Users/acami/.codex/worktrees/business-phase2-landing-8000/veci-landing             20a8596 [feat/business-lifecycle-phase2-landing]
C:/Users/acami/.codex/worktrees/business-phase2-landing/veci-landing                  f2e2df5 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-create-landing/landing-community-v1-node26  6fed457 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/community-lifecycle-landing/veci-landing              925e3e1 [codex/community-v1-landing]
C:/Users/acami/.codex/worktrees/eslint10-pr57-validation/veci-landing                 924773a (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-location-edit                            cde86b2 [codex/fix-business-location-edit]
C:/Users/acami/Desktop/VECI Landing/landing-business-phase2-integration               20a8596 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/landing-community-v1-node26                       f5a3e8c [codex/community-v1-node26]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\business-phase2-landing\veci-landing

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## HEAD (no branch)
 M src/app/[locale]/business/[slug]/page.tsx
 M src/components/business/businessPublicPage/BusinessPricing.tsx
 M src/test/business-detail-display.test.tsx
git rev-parse HEAD
f2e2df562ae58a9bf53d1259cdea205942946a3d
git rev-parse --verify refs/remotes/origin/main
8f749f035e36d1fc24bbdbd5af7938100466fae6
git branch --list --format=%(refname:short)
(no branch)
add/footer
add/privacy
admin/business
admin/businessPage
analytics
backup/main-before-github-sync
chore/add-pull-request-template
chore/setup-dependabot
ci/checkpoint
codex/business-lifecycle-phase2-integration
codex/community-v1-landing
codex/community-v1-node26
codex/fix-business-location-edit
dicovery/events/business
dicovery/unification
docs/add-security-policy
feat/business-lifecycle-phase2-landing
feat/freelancer-deletion
feature/Seo
feature/admin
feature/adminBuild
feature/adminDashboard
feature/analytics/layout
feature/auth
feature/create/event
feature/discovery
feature/favoritespage
feature/languages
feature/locationMap/business
feature/locationMap/events
feature/publicContent/business
feature/publicContent/events
feature/reset-password
feature/ressetPasword-completed
feature/seurePages/profilePage
feture/reset-password-fixed
fix/adminDashboard
frontend/ci
image/fixing
lenguage/components
main
master
multilenguage/login
my/business/events
privacydatapolicy
pubkicbusinnes/newfields
svgErrors
svgErrors-integrated
testing/logingForm
update/authTypes
update/businesform/toasting
update/businespage
update/business/events/mainpage
update/dicovery/layout
update/discoveryfilter
update/featureCreate/business
update/language/business/events
update/location/businessform
update/publiccontent/events
update/ux
upfate/adminMigration
git worktree list
C:/Users/acami/Desktop/VECI Landing/veci-landing                                      f2e2df5 [svgErrors-integrated]
C:/Users/acami/.codex/worktrees/business-phase2-landing-8000/veci-landing             20a8596 [feat/business-lifecycle-phase2-landing]
C:/Users/acami/.codex/worktrees/business-phase2-landing/veci-landing                  f2e2df5 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-create-landing/landing-community-v1-node26  6fed457 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/community-lifecycle-landing/veci-landing              925e3e1 [codex/community-v1-landing]
C:/Users/acami/.codex/worktrees/eslint10-pr57-validation/veci-landing                 924773a (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-location-edit                            cde86b2 [codex/fix-business-location-edit]
C:/Users/acami/Desktop/VECI Landing/landing-business-phase2-integration               20a8596 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/landing-community-v1-node26                       f5a3e8c [codex/community-v1-node26]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\business-phase2-mobile\VECI

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## feat/business-lifecycle-phase2-mobile
 M apps/mobile/app/business/CreateBusinessScreen.tsx
 M apps/mobile/app/business/[id].tsx
 M apps/mobile/eslint.config.js
 M apps/mobile/package-lock.json
 M apps/mobile/package.json
 M apps/mobile/src/api/clients.test.ts
 M apps/mobile/src/features/auth/screens/LoginScreen.tsx
 M apps/mobile/src/features/business/api/business.api.ts
 M apps/mobile/src/features/business/components/BusinessDetailStatus.tsx
 M apps/mobile/src/features/business/components/BusinessForm.tsx
 M apps/mobile/src/features/business/components/MyBusinnessCard.tsx
 M apps/mobile/src/features/business/hooks/useCreateBusiness.ts
 M apps/mobile/src/features/events/screens/EventDetailScreen.tsx
?? apps/mobile/metro.config.js
?? apps/mobile/src/features/business/business-form.helpers.test.ts
?? apps/mobile/src/features/business/business-form.helpers.ts
?? apps/mobile/src/features/business/business-form.types.ts
git rev-parse HEAD
55683b7b3a36390300fee31a1e03274bcddd5955
git rev-parse --verify refs/remotes/origin/main
73d5fa74028492a8ec2a65ed8d4ccc0f5e7f4f77
git branch --list --format=%(refname:short)
admin/business
atchitectureUpdate/sharedContacts
businesbuilder/schedule
businessmodel/schedule
checkpoint/attached/events
chore/contracts-release-0.2.0
chore/contracts-release-0.4.0
codex/business-lifecycle-phase2-integration
codex/community-v1-e2e
codex/community-v1-integration
codex/community-v1-integration-authorfix
codex/mobile-phase1-ci
dev
discover/unification
error/handling
event/model/slug
eventslug/public
feat/backend-discover-canonical-slug
feat/business-lifecycle-phase2-backend
feat/business-lifecycle-phase2-mobile
feat/business-shared-contracts
feat/discover-business-filter
feat/events-official-business
feat/favorites-system
feat/freelancer-v1
feat/infinite-scroll-discover
feat/mobile-business-phase-1
feat/react-query-and-create-event-flow
feat/testing-and-ci
featur/BusinessesService/slug
feature/admin
feature/admin-RejectEvent
feature/admingAuth
feature/auth-system
feature/business
feature/business-form-improvements
feature/business-ui-improvements
feature/businessPipeLine
feature/discover-business-email
feature/discover-search-filters
feature/event-analytics-tracking
feature/event-date-ui
feature/event-improvements
feature/event-map-fixand-business-ui
feature/event-user-context-attend-fix
feature/eventLandingPage
feature/frontend-setup
feature/google-login-frontend-completed
feature/landing-page
feature/onboarding
feature/publicDiscovery
feature/publicInfoReturned
feature/rejectEvent-ByAdmin
feature/reset-password
feature/reset-pasword-backend
feature/reset-pasword-flow
feature/signup-Google
feature/slug
feature/sponsored-events
feature/update/discoveryPipeline/business
feature/user-profile
feature/userPlan-businessRate
featureAdmin/refactored
fix-confirmationEmail
fix-frontend-link
fix/admin-routes
fix/adminRoutesImport
fix/clgToDebugg
fix/contracts-clean-build
fix/events-validation-and-types
fix/google-provider-library
fix/google-signin-method
fix/mobile-google-auth
fix/profile-upload-img
fix/register-login
fix/render-typescript-config
fixingResolver
main
packages/unifocation
slug/events/update
stting-onboarding
test/attached/events
update/AdminAuth
update/addRoutingTodiscovery
update/admin-new-endpoints
update/adminAprove
update/auth/typingJwt
update/businessmodel
update/businesvalidationdata
update/clgToDebuggAproveEvent
update/discover
update/event-model
update/events/price/pdf/links
update/featureAdmin/refactored
update/gdpr
update/moderationSystem
update/publicContent/Events
update/publicContent/locationContract
update/publicContent/siximages
update/publicbusinnesdto
update/publicpage
update/readme
update/temporal-userID
update/uploadProfileImg
update/uploadService
update/usersPipeLine/contractunification
updatecontract/publicContent
verification/email/update
git worktree list
C:/Users/acami/Desktop/VECI                                                                         81a2523 [main]
C:/Users/acami/.codex/worktrees/business-phase2-backend/VECI                                        55683b7 [feat/business-lifecycle-phase2-backend]
C:/Users/acami/.codex/worktrees/business-phase2-mobile/VECI                                         55683b7 [feat/business-lifecycle-phase2-mobile]
C:/Users/acami/.codex/worktrees/business-phase2-monorepo/VECI                                       94344a4 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-lifecycle-monorepo/business-lifecycle-phase2-integration  ecabadd [codex/community-v1-integration]
C:/Users/acami/.codex/worktrees/contracts-040-pr/VECI                                               73d5fa7 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/mobile-phase1-ci                                                    a05f0d1 [codex/mobile-phase1-ci]
C:/Users/acami/AppData/Local/Temp/veci-ci-expo-clean-bc23d98a36344c73a86f48bb16db7f38               2e4786e (detached HEAD)
C:/Users/acami/AppData/Local/Temp/veci-community-authorfix-836df345b0f9460da07018bbb90622a6         f039d00 [codex/community-v1-integration-authorfix]
C:/Users/acami/AppData/Local/Temp/veci-contracts-publish-050-ae81c5d779b94078bcba3e0aa0ccf94b       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-lifecycle-phase2-integration                           1cc26b6 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/community-v1-e2e                                                8147175 [codex/community-v1-e2e]
C:/Users/acami/Desktop/VECI-backend-discovery-candidate                                             b37f792 [feat/backend-discover-canonical-slug]
C:/Users/acami/Desktop/VECI-contracts-release                                                       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI-mobile-business-phase-1                                                 94344a4 [feat/mobile-business-phase-1]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
apps/mobile/package-lock.json
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\business-phase2-monorepo\VECI

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## HEAD (no branch)
 M apps/backend/src/modules/business/business.builder.ts
 M apps/backend/src/modules/business/business.http.test.ts
 M apps/backend/src/modules/business/business.persistence.test.ts
 M apps/backend/src/modules/business/business.service.test.ts
 M apps/backend/src/modules/business/business.service.ts
 M apps/mobile/app/business/CreateBusinessScreen.tsx
 M apps/mobile/app/business/[id].tsx
 M apps/mobile/package-lock.json
 M apps/mobile/package.json
 M apps/mobile/src/api/clients.test.ts
 M apps/mobile/src/features/auth/screens/LoginScreen.tsx
 M apps/mobile/src/features/business/api/business.api.ts
 M apps/mobile/src/features/business/components/BusinessDetailStatus.tsx
 M apps/mobile/src/features/business/components/BusinessForm.tsx
 M apps/mobile/src/features/business/components/MyBusinnessCard.tsx
 M apps/mobile/src/features/business/hooks/useCreateBusiness.ts
 M apps/mobile/src/features/events/screens/EventDetailScreen.tsx
 M jest.config.js
 M package-lock.json
 M package.json
 M packages/contracts/package.json
 M packages/contracts/src/business/business.request.schema.test.ts
 M packages/contracts/src/business/business.request.schema.ts
 M packages/contracts/src/business/business.schema.ts
 M packages/contracts/src/business/business.types.ts
 M packages/contracts/src/index.ts
?? apps/mobile/metro.config.js
?? apps/mobile/src/features/business/business-form.helpers.test.ts
?? apps/mobile/src/features/business/business-form.helpers.ts
?? apps/mobile/src/features/business/business-form.types.ts
?? docs/business-lifecycle-phase-2.md
git rev-parse HEAD
94344a4b15c92afa80a1222d4c6b5cb18badb43c
git rev-parse --verify refs/remotes/origin/main
73d5fa74028492a8ec2a65ed8d4ccc0f5e7f4f77
git branch --list --format=%(refname:short)
(no branch)
admin/business
atchitectureUpdate/sharedContacts
businesbuilder/schedule
businessmodel/schedule
checkpoint/attached/events
chore/contracts-release-0.2.0
chore/contracts-release-0.4.0
codex/business-lifecycle-phase2-integration
codex/community-v1-e2e
codex/community-v1-integration
codex/community-v1-integration-authorfix
codex/mobile-phase1-ci
dev
discover/unification
error/handling
event/model/slug
eventslug/public
feat/backend-discover-canonical-slug
feat/business-lifecycle-phase2-backend
feat/business-lifecycle-phase2-mobile
feat/business-shared-contracts
feat/discover-business-filter
feat/events-official-business
feat/favorites-system
feat/freelancer-v1
feat/infinite-scroll-discover
feat/mobile-business-phase-1
feat/react-query-and-create-event-flow
feat/testing-and-ci
featur/BusinessesService/slug
feature/admin
feature/admin-RejectEvent
feature/admingAuth
feature/auth-system
feature/business
feature/business-form-improvements
feature/business-ui-improvements
feature/businessPipeLine
feature/discover-business-email
feature/discover-search-filters
feature/event-analytics-tracking
feature/event-date-ui
feature/event-improvements
feature/event-map-fixand-business-ui
feature/event-user-context-attend-fix
feature/eventLandingPage
feature/frontend-setup
feature/google-login-frontend-completed
feature/landing-page
feature/onboarding
feature/publicDiscovery
feature/publicInfoReturned
feature/rejectEvent-ByAdmin
feature/reset-password
feature/reset-pasword-backend
feature/reset-pasword-flow
feature/signup-Google
feature/slug
feature/sponsored-events
feature/update/discoveryPipeline/business
feature/user-profile
feature/userPlan-businessRate
featureAdmin/refactored
fix-confirmationEmail
fix-frontend-link
fix/admin-routes
fix/adminRoutesImport
fix/clgToDebugg
fix/contracts-clean-build
fix/events-validation-and-types
fix/google-provider-library
fix/google-signin-method
fix/mobile-google-auth
fix/profile-upload-img
fix/register-login
fix/render-typescript-config
fixingResolver
main
packages/unifocation
slug/events/update
stting-onboarding
test/attached/events
update/AdminAuth
update/addRoutingTodiscovery
update/admin-new-endpoints
update/adminAprove
update/auth/typingJwt
update/businessmodel
update/businesvalidationdata
update/clgToDebuggAproveEvent
update/discover
update/event-model
update/events/price/pdf/links
update/featureAdmin/refactored
update/gdpr
update/moderationSystem
update/publicContent/Events
update/publicContent/locationContract
update/publicContent/siximages
update/publicbusinnesdto
update/publicpage
update/readme
update/temporal-userID
update/uploadProfileImg
update/uploadService
update/usersPipeLine/contractunification
updatecontract/publicContent
verification/email/update
git worktree list
C:/Users/acami/Desktop/VECI                                                                         81a2523 [main]
C:/Users/acami/.codex/worktrees/business-phase2-backend/VECI                                        55683b7 [feat/business-lifecycle-phase2-backend]
C:/Users/acami/.codex/worktrees/business-phase2-mobile/VECI                                         55683b7 [feat/business-lifecycle-phase2-mobile]
C:/Users/acami/.codex/worktrees/business-phase2-monorepo/VECI                                       94344a4 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-lifecycle-monorepo/business-lifecycle-phase2-integration  ecabadd [codex/community-v1-integration]
C:/Users/acami/.codex/worktrees/contracts-040-pr/VECI                                               73d5fa7 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/mobile-phase1-ci                                                    a05f0d1 [codex/mobile-phase1-ci]
C:/Users/acami/AppData/Local/Temp/veci-ci-expo-clean-bc23d98a36344c73a86f48bb16db7f38               2e4786e (detached HEAD)
C:/Users/acami/AppData/Local/Temp/veci-community-authorfix-836df345b0f9460da07018bbb90622a6         f039d00 [codex/community-v1-integration-authorfix]
C:/Users/acami/AppData/Local/Temp/veci-contracts-publish-050-ae81c5d779b94078bcba3e0aa0ccf94b       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-lifecycle-phase2-integration                           1cc26b6 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/community-v1-e2e                                                8147175 [codex/community-v1-e2e]
C:/Users/acami/Desktop/VECI-backend-discovery-candidate                                             b37f792 [feat/backend-discover-canonical-slug]
C:/Users/acami/Desktop/VECI-contracts-release                                                       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI-mobile-business-phase-1                                                 94344a4 [feat/mobile-business-phase-1]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
apps/mobile/package-lock.json
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\community-create-landing\landing-community-v1-node26

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## feat/freelancer-deletion...origin/feat/freelancer-deletion
git rev-parse HEAD
6fed4570acfac5d75ae8b4d9375f51d955bf9217
git rev-parse --verify refs/remotes/origin/main
8f749f035e36d1fc24bbdbd5af7938100466fae6
git branch --list --format=%(refname:short)
add/footer
add/privacy
admin/business
admin/businessPage
analytics
backup/main-before-github-sync
chore/add-pull-request-template
chore/setup-dependabot
ci/checkpoint
codex/business-lifecycle-phase2-integration
codex/community-v1-landing
codex/community-v1-node26
codex/fix-business-location-edit
dicovery/events/business
dicovery/unification
docs/add-security-policy
feat/business-lifecycle-phase2-landing
feat/freelancer-deletion
feature/Seo
feature/admin
feature/adminBuild
feature/adminDashboard
feature/analytics/layout
feature/auth
feature/create/event
feature/discovery
feature/favoritespage
feature/languages
feature/locationMap/business
feature/locationMap/events
feature/publicContent/business
feature/publicContent/events
feature/reset-password
feature/ressetPasword-completed
feature/seurePages/profilePage
feture/reset-password-fixed
fix/adminDashboard
frontend/ci
image/fixing
lenguage/components
main
master
multilenguage/login
my/business/events
privacydatapolicy
pubkicbusinnes/newfields
svgErrors
svgErrors-integrated
testing/logingForm
update/authTypes
update/businesform/toasting
update/businespage
update/business/events/mainpage
update/dicovery/layout
update/discoveryfilter
update/featureCreate/business
update/language/business/events
update/location/businessform
update/publiccontent/events
update/ux
upfate/adminMigration
git worktree list
C:/Users/acami/Desktop/VECI Landing/veci-landing                                      f2e2df5 [svgErrors-integrated]
C:/Users/acami/.codex/worktrees/business-phase2-landing-8000/veci-landing             20a8596 [feat/business-lifecycle-phase2-landing]
C:/Users/acami/.codex/worktrees/business-phase2-landing/veci-landing                  f2e2df5 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-create-landing/landing-community-v1-node26  6fed457 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/community-lifecycle-landing/veci-landing              925e3e1 [codex/community-v1-landing]
C:/Users/acami/.codex/worktrees/eslint10-pr57-validation/veci-landing                 924773a (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-location-edit                            cde86b2 [codex/fix-business-location-edit]
C:/Users/acami/Desktop/VECI Landing/landing-business-phase2-integration               20a8596 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/landing-community-v1-node26                       f5a3e8c [codex/community-v1-node26]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\community-lifecycle-landing\veci-landing

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## codex/community-v1-landing...origin/codex/community-v1-landing
git rev-parse HEAD
925e3e1962c209dc3394daafb46242b862ca1a76
git rev-parse --verify refs/remotes/origin/main
8f749f035e36d1fc24bbdbd5af7938100466fae6
git branch --list --format=%(refname:short)
add/footer
add/privacy
admin/business
admin/businessPage
analytics
backup/main-before-github-sync
chore/add-pull-request-template
chore/setup-dependabot
ci/checkpoint
codex/business-lifecycle-phase2-integration
codex/community-v1-landing
codex/community-v1-node26
codex/fix-business-location-edit
dicovery/events/business
dicovery/unification
docs/add-security-policy
feat/business-lifecycle-phase2-landing
feat/freelancer-deletion
feature/Seo
feature/admin
feature/adminBuild
feature/adminDashboard
feature/analytics/layout
feature/auth
feature/create/event
feature/discovery
feature/favoritespage
feature/languages
feature/locationMap/business
feature/locationMap/events
feature/publicContent/business
feature/publicContent/events
feature/reset-password
feature/ressetPasword-completed
feature/seurePages/profilePage
feture/reset-password-fixed
fix/adminDashboard
frontend/ci
image/fixing
lenguage/components
main
master
multilenguage/login
my/business/events
privacydatapolicy
pubkicbusinnes/newfields
svgErrors
svgErrors-integrated
testing/logingForm
update/authTypes
update/businesform/toasting
update/businespage
update/business/events/mainpage
update/dicovery/layout
update/discoveryfilter
update/featureCreate/business
update/language/business/events
update/location/businessform
update/publiccontent/events
update/ux
upfate/adminMigration
git worktree list
C:/Users/acami/Desktop/VECI Landing/veci-landing                                      f2e2df5 [svgErrors-integrated]
C:/Users/acami/.codex/worktrees/business-phase2-landing-8000/veci-landing             20a8596 [feat/business-lifecycle-phase2-landing]
C:/Users/acami/.codex/worktrees/business-phase2-landing/veci-landing                  f2e2df5 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-create-landing/landing-community-v1-node26  6fed457 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/community-lifecycle-landing/veci-landing              925e3e1 [codex/community-v1-landing]
C:/Users/acami/.codex/worktrees/eslint10-pr57-validation/veci-landing                 924773a (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-location-edit                            cde86b2 [codex/fix-business-location-edit]
C:/Users/acami/Desktop/VECI Landing/landing-business-phase2-integration               20a8596 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/landing-community-v1-node26                       f5a3e8c [codex/community-v1-node26]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\community-lifecycle-monorepo\business-lifecycle-phase2-integration

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## codex/community-v1-integration...origin/codex/community-v1-integration
 M package.json
git rev-parse HEAD
ecabaddeb35fc7bb5e5ffa591bceec4b1ad93b45
git rev-parse --verify refs/remotes/origin/main
73d5fa74028492a8ec2a65ed8d4ccc0f5e7f4f77
git branch --list --format=%(refname:short)
admin/business
atchitectureUpdate/sharedContacts
businesbuilder/schedule
businessmodel/schedule
checkpoint/attached/events
chore/contracts-release-0.2.0
chore/contracts-release-0.4.0
codex/business-lifecycle-phase2-integration
codex/community-v1-e2e
codex/community-v1-integration
codex/community-v1-integration-authorfix
codex/mobile-phase1-ci
dev
discover/unification
error/handling
event/model/slug
eventslug/public
feat/backend-discover-canonical-slug
feat/business-lifecycle-phase2-backend
feat/business-lifecycle-phase2-mobile
feat/business-shared-contracts
feat/discover-business-filter
feat/events-official-business
feat/favorites-system
feat/freelancer-v1
feat/infinite-scroll-discover
feat/mobile-business-phase-1
feat/react-query-and-create-event-flow
feat/testing-and-ci
featur/BusinessesService/slug
feature/admin
feature/admin-RejectEvent
feature/admingAuth
feature/auth-system
feature/business
feature/business-form-improvements
feature/business-ui-improvements
feature/businessPipeLine
feature/discover-business-email
feature/discover-search-filters
feature/event-analytics-tracking
feature/event-date-ui
feature/event-improvements
feature/event-map-fixand-business-ui
feature/event-user-context-attend-fix
feature/eventLandingPage
feature/frontend-setup
feature/google-login-frontend-completed
feature/landing-page
feature/onboarding
feature/publicDiscovery
feature/publicInfoReturned
feature/rejectEvent-ByAdmin
feature/reset-password
feature/reset-pasword-backend
feature/reset-pasword-flow
feature/signup-Google
feature/slug
feature/sponsored-events
feature/update/discoveryPipeline/business
feature/user-profile
feature/userPlan-businessRate
featureAdmin/refactored
fix-confirmationEmail
fix-frontend-link
fix/admin-routes
fix/adminRoutesImport
fix/clgToDebugg
fix/contracts-clean-build
fix/events-validation-and-types
fix/google-provider-library
fix/google-signin-method
fix/mobile-google-auth
fix/profile-upload-img
fix/register-login
fix/render-typescript-config
fixingResolver
main
packages/unifocation
slug/events/update
stting-onboarding
test/attached/events
update/AdminAuth
update/addRoutingTodiscovery
update/admin-new-endpoints
update/adminAprove
update/auth/typingJwt
update/businessmodel
update/businesvalidationdata
update/clgToDebuggAproveEvent
update/discover
update/event-model
update/events/price/pdf/links
update/featureAdmin/refactored
update/gdpr
update/moderationSystem
update/publicContent/Events
update/publicContent/locationContract
update/publicContent/siximages
update/publicbusinnesdto
update/publicpage
update/readme
update/temporal-userID
update/uploadProfileImg
update/uploadService
update/usersPipeLine/contractunification
updatecontract/publicContent
verification/email/update
git worktree list
C:/Users/acami/Desktop/VECI                                                                         81a2523 [main]
C:/Users/acami/.codex/worktrees/business-phase2-backend/VECI                                        55683b7 [feat/business-lifecycle-phase2-backend]
C:/Users/acami/.codex/worktrees/business-phase2-mobile/VECI                                         55683b7 [feat/business-lifecycle-phase2-mobile]
C:/Users/acami/.codex/worktrees/business-phase2-monorepo/VECI                                       94344a4 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-lifecycle-monorepo/business-lifecycle-phase2-integration  ecabadd [codex/community-v1-integration]
C:/Users/acami/.codex/worktrees/contracts-040-pr/VECI                                               73d5fa7 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/mobile-phase1-ci                                                    a05f0d1 [codex/mobile-phase1-ci]
C:/Users/acami/AppData/Local/Temp/veci-ci-expo-clean-bc23d98a36344c73a86f48bb16db7f38               2e4786e (detached HEAD)
C:/Users/acami/AppData/Local/Temp/veci-community-authorfix-836df345b0f9460da07018bbb90622a6         f039d00 [codex/community-v1-integration-authorfix]
C:/Users/acami/AppData/Local/Temp/veci-contracts-publish-050-ae81c5d779b94078bcba3e0aa0ccf94b       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-lifecycle-phase2-integration                           1cc26b6 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/community-v1-e2e                                                8147175 [codex/community-v1-e2e]
C:/Users/acami/Desktop/VECI-backend-discovery-candidate                                             b37f792 [feat/backend-discover-canonical-slug]
C:/Users/acami/Desktop/VECI-contracts-release                                                       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI-mobile-business-phase-1                                                 94344a4 [feat/mobile-business-phase-1]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\contracts-040-pr\VECI

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## feat/freelancer-v1
git rev-parse HEAD
73d5fa74028492a8ec2a65ed8d4ccc0f5e7f4f77
git rev-parse --verify refs/remotes/origin/main
73d5fa74028492a8ec2a65ed8d4ccc0f5e7f4f77
git branch --list --format=%(refname:short)
admin/business
atchitectureUpdate/sharedContacts
businesbuilder/schedule
businessmodel/schedule
checkpoint/attached/events
chore/contracts-release-0.2.0
chore/contracts-release-0.4.0
codex/business-lifecycle-phase2-integration
codex/community-v1-e2e
codex/community-v1-integration
codex/community-v1-integration-authorfix
codex/mobile-phase1-ci
dev
discover/unification
error/handling
event/model/slug
eventslug/public
feat/backend-discover-canonical-slug
feat/business-lifecycle-phase2-backend
feat/business-lifecycle-phase2-mobile
feat/business-shared-contracts
feat/discover-business-filter
feat/events-official-business
feat/favorites-system
feat/freelancer-v1
feat/infinite-scroll-discover
feat/mobile-business-phase-1
feat/react-query-and-create-event-flow
feat/testing-and-ci
featur/BusinessesService/slug
feature/admin
feature/admin-RejectEvent
feature/admingAuth
feature/auth-system
feature/business
feature/business-form-improvements
feature/business-ui-improvements
feature/businessPipeLine
feature/discover-business-email
feature/discover-search-filters
feature/event-analytics-tracking
feature/event-date-ui
feature/event-improvements
feature/event-map-fixand-business-ui
feature/event-user-context-attend-fix
feature/eventLandingPage
feature/frontend-setup
feature/google-login-frontend-completed
feature/landing-page
feature/onboarding
feature/publicDiscovery
feature/publicInfoReturned
feature/rejectEvent-ByAdmin
feature/reset-password
feature/reset-pasword-backend
feature/reset-pasword-flow
feature/signup-Google
feature/slug
feature/sponsored-events
feature/update/discoveryPipeline/business
feature/user-profile
feature/userPlan-businessRate
featureAdmin/refactored
fix-confirmationEmail
fix-frontend-link
fix/admin-routes
fix/adminRoutesImport
fix/clgToDebugg
fix/contracts-clean-build
fix/events-validation-and-types
fix/google-provider-library
fix/google-signin-method
fix/mobile-google-auth
fix/profile-upload-img
fix/register-login
fix/render-typescript-config
fixingResolver
main
packages/unifocation
slug/events/update
stting-onboarding
test/attached/events
update/AdminAuth
update/addRoutingTodiscovery
update/admin-new-endpoints
update/adminAprove
update/auth/typingJwt
update/businessmodel
update/businesvalidationdata
update/clgToDebuggAproveEvent
update/discover
update/event-model
update/events/price/pdf/links
update/featureAdmin/refactored
update/gdpr
update/moderationSystem
update/publicContent/Events
update/publicContent/locationContract
update/publicContent/siximages
update/publicbusinnesdto
update/publicpage
update/readme
update/temporal-userID
update/uploadProfileImg
update/uploadService
update/usersPipeLine/contractunification
updatecontract/publicContent
verification/email/update
git worktree list
C:/Users/acami/Desktop/VECI                                                                         81a2523 [main]
C:/Users/acami/.codex/worktrees/business-phase2-backend/VECI                                        55683b7 [feat/business-lifecycle-phase2-backend]
C:/Users/acami/.codex/worktrees/business-phase2-mobile/VECI                                         55683b7 [feat/business-lifecycle-phase2-mobile]
C:/Users/acami/.codex/worktrees/business-phase2-monorepo/VECI                                       94344a4 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-lifecycle-monorepo/business-lifecycle-phase2-integration  ecabadd [codex/community-v1-integration]
C:/Users/acami/.codex/worktrees/contracts-040-pr/VECI                                               73d5fa7 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/mobile-phase1-ci                                                    a05f0d1 [codex/mobile-phase1-ci]
C:/Users/acami/AppData/Local/Temp/veci-ci-expo-clean-bc23d98a36344c73a86f48bb16db7f38               2e4786e (detached HEAD)
C:/Users/acami/AppData/Local/Temp/veci-community-authorfix-836df345b0f9460da07018bbb90622a6         f039d00 [codex/community-v1-integration-authorfix]
C:/Users/acami/AppData/Local/Temp/veci-contracts-publish-050-ae81c5d779b94078bcba3e0aa0ccf94b       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-lifecycle-phase2-integration                           1cc26b6 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/community-v1-e2e                                                8147175 [codex/community-v1-e2e]
C:/Users/acami/Desktop/VECI-backend-discovery-candidate                                             b37f792 [feat/backend-discover-canonical-slug]
C:/Users/acami/Desktop/VECI-contracts-release                                                       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI-mobile-business-phase-1                                                 94344a4 [feat/mobile-business-phase-1]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\eslint10-pr57-validation\veci-landing

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## HEAD (no branch)
git rev-parse HEAD
924773a6ce3e5f217cad3ac095b7291e8504430e
git rev-parse --verify refs/remotes/origin/main
8f749f035e36d1fc24bbdbd5af7938100466fae6
git branch --list --format=%(refname:short)
(no branch)
add/footer
add/privacy
admin/business
admin/businessPage
analytics
backup/main-before-github-sync
chore/add-pull-request-template
chore/setup-dependabot
ci/checkpoint
codex/business-lifecycle-phase2-integration
codex/community-v1-landing
codex/community-v1-node26
codex/fix-business-location-edit
dicovery/events/business
dicovery/unification
docs/add-security-policy
feat/business-lifecycle-phase2-landing
feat/freelancer-deletion
feature/Seo
feature/admin
feature/adminBuild
feature/adminDashboard
feature/analytics/layout
feature/auth
feature/create/event
feature/discovery
feature/favoritespage
feature/languages
feature/locationMap/business
feature/locationMap/events
feature/publicContent/business
feature/publicContent/events
feature/reset-password
feature/ressetPasword-completed
feature/seurePages/profilePage
feture/reset-password-fixed
fix/adminDashboard
frontend/ci
image/fixing
lenguage/components
main
master
multilenguage/login
my/business/events
privacydatapolicy
pubkicbusinnes/newfields
svgErrors
svgErrors-integrated
testing/logingForm
update/authTypes
update/businesform/toasting
update/businespage
update/business/events/mainpage
update/dicovery/layout
update/discoveryfilter
update/featureCreate/business
update/language/business/events
update/location/businessform
update/publiccontent/events
update/ux
upfate/adminMigration
git worktree list
C:/Users/acami/Desktop/VECI Landing/veci-landing                                      f2e2df5 [svgErrors-integrated]
C:/Users/acami/.codex/worktrees/business-phase2-landing-8000/veci-landing             20a8596 [feat/business-lifecycle-phase2-landing]
C:/Users/acami/.codex/worktrees/business-phase2-landing/veci-landing                  f2e2df5 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-create-landing/landing-community-v1-node26  6fed457 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/community-lifecycle-landing/veci-landing              925e3e1 [codex/community-v1-landing]
C:/Users/acami/.codex/worktrees/eslint10-pr57-validation/veci-landing                 924773a (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-location-edit                            cde86b2 [codex/fix-business-location-edit]
C:/Users/acami/Desktop/VECI Landing/landing-business-phase2-integration               20a8596 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/landing-community-v1-node26                       f5a3e8c [codex/community-v1-node26]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\veci-be\monorepo

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## codex/veci-be-001
git rev-parse HEAD
6da191e354acb3a577003f503b53bb9cd6646a01
git rev-parse --verify refs/remotes/origin/main
6da191e354acb3a577003f503b53bb9cd6646a01
git branch --list --format=%(refname:short)
codex/business-location-update
codex/contracts-0.7.0-release-candidate
codex/veci-be-001
codex/veci-mob-001
docs/update-project-documentation
feat/freelancer-deletion
feat/freelancer-v1
feat/secure-password-change
fix/freelancer-approval-reset
fix/password-recovery-security
main
git worktree list
C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo          c815db8 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/veci-be/monorepo               6da191e [codex/veci-be-001]
C:/Users/acami/.codex/worktrees/veci-mob/monorepo              6da191e [codex/veci-mob-001]
C:/Users/acami/Desktop/VECI Landing/contracts-0.7.0-candidate  fa9ecea [codex/contracts-0.7.0-release-candidate]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\veci-mob\monorepo

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## codex/veci-mob-001
git rev-parse HEAD
6da191e354acb3a577003f503b53bb9cd6646a01
git rev-parse --verify refs/remotes/origin/main
6da191e354acb3a577003f503b53bb9cd6646a01
git branch --list --format=%(refname:short)
codex/business-location-update
codex/contracts-0.7.0-release-candidate
codex/veci-be-001
codex/veci-mob-001
docs/update-project-documentation
feat/freelancer-deletion
feat/freelancer-v1
feat/secure-password-change
fix/freelancer-approval-reset
fix/password-recovery-security
main
git worktree list
C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo          c815db8 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/veci-be/monorepo               6da191e [codex/veci-be-001]
C:/Users/acami/.codex/worktrees/veci-mob/monorepo              6da191e [codex/veci-mob-001]
C:/Users/acami/Desktop/VECI Landing/contracts-0.7.0-candidate  fa9ecea [codex/contracts-0.7.0-release-candidate]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
package-lock.json
~~~

## C:\Users\acami\.codex\worktrees\veci-web\landing

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## codex/veci-web-001
git rev-parse HEAD
c737fde4f274969e26ccfe630ec09657b8ec2613
git rev-parse --verify refs/remotes/origin/main
c737fde4f274969e26ccfe630ec09657b8ec2613
git branch --list --format=%(refname:short)
codex/veci-web-001
docs/update-project-documentation
feat/freelancer-v1
feat/password-change-ui
main
git worktree list
C:/Users/acami/Desktop/VECI-WORKSPACE/landing     59c7671 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/veci-web/landing  c737fde [codex/veci-web-001]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\business-lifecycle-phase2-integration

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## codex/business-lifecycle-phase2-integration...origin/main [behind 24]
 M apps/mobile/src/features/auth/screens/LoginScreen.tsx
 M apps/mobile/src/features/events/screens/EventDetailScreen.tsx
git rev-parse HEAD
1cc26b67cf3935048365eecb6291c27baa877074
git rev-parse --verify refs/remotes/origin/main
73d5fa74028492a8ec2a65ed8d4ccc0f5e7f4f77
git branch --list --format=%(refname:short)
admin/business
atchitectureUpdate/sharedContacts
businesbuilder/schedule
businessmodel/schedule
checkpoint/attached/events
chore/contracts-release-0.2.0
chore/contracts-release-0.4.0
codex/business-lifecycle-phase2-integration
codex/community-v1-e2e
codex/community-v1-integration
codex/community-v1-integration-authorfix
codex/mobile-phase1-ci
dev
discover/unification
error/handling
event/model/slug
eventslug/public
feat/backend-discover-canonical-slug
feat/business-lifecycle-phase2-backend
feat/business-lifecycle-phase2-mobile
feat/business-shared-contracts
feat/discover-business-filter
feat/events-official-business
feat/favorites-system
feat/freelancer-v1
feat/infinite-scroll-discover
feat/mobile-business-phase-1
feat/react-query-and-create-event-flow
feat/testing-and-ci
featur/BusinessesService/slug
feature/admin
feature/admin-RejectEvent
feature/admingAuth
feature/auth-system
feature/business
feature/business-form-improvements
feature/business-ui-improvements
feature/businessPipeLine
feature/discover-business-email
feature/discover-search-filters
feature/event-analytics-tracking
feature/event-date-ui
feature/event-improvements
feature/event-map-fixand-business-ui
feature/event-user-context-attend-fix
feature/eventLandingPage
feature/frontend-setup
feature/google-login-frontend-completed
feature/landing-page
feature/onboarding
feature/publicDiscovery
feature/publicInfoReturned
feature/rejectEvent-ByAdmin
feature/reset-password
feature/reset-pasword-backend
feature/reset-pasword-flow
feature/signup-Google
feature/slug
feature/sponsored-events
feature/update/discoveryPipeline/business
feature/user-profile
feature/userPlan-businessRate
featureAdmin/refactored
fix-confirmationEmail
fix-frontend-link
fix/admin-routes
fix/adminRoutesImport
fix/clgToDebugg
fix/contracts-clean-build
fix/events-validation-and-types
fix/google-provider-library
fix/google-signin-method
fix/mobile-google-auth
fix/profile-upload-img
fix/register-login
fix/render-typescript-config
fixingResolver
main
packages/unifocation
slug/events/update
stting-onboarding
test/attached/events
update/AdminAuth
update/addRoutingTodiscovery
update/admin-new-endpoints
update/adminAprove
update/auth/typingJwt
update/businessmodel
update/businesvalidationdata
update/clgToDebuggAproveEvent
update/discover
update/event-model
update/events/price/pdf/links
update/featureAdmin/refactored
update/gdpr
update/moderationSystem
update/publicContent/Events
update/publicContent/locationContract
update/publicContent/siximages
update/publicbusinnesdto
update/publicpage
update/readme
update/temporal-userID
update/uploadProfileImg
update/uploadService
update/usersPipeLine/contractunification
updatecontract/publicContent
verification/email/update
git worktree list
C:/Users/acami/Desktop/VECI                                                                         81a2523 [main]
C:/Users/acami/.codex/worktrees/business-phase2-backend/VECI                                        55683b7 [feat/business-lifecycle-phase2-backend]
C:/Users/acami/.codex/worktrees/business-phase2-mobile/VECI                                         55683b7 [feat/business-lifecycle-phase2-mobile]
C:/Users/acami/.codex/worktrees/business-phase2-monorepo/VECI                                       94344a4 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-lifecycle-monorepo/business-lifecycle-phase2-integration  ecabadd [codex/community-v1-integration]
C:/Users/acami/.codex/worktrees/contracts-040-pr/VECI                                               73d5fa7 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/mobile-phase1-ci                                                    a05f0d1 [codex/mobile-phase1-ci]
C:/Users/acami/AppData/Local/Temp/veci-ci-expo-clean-bc23d98a36344c73a86f48bb16db7f38               2e4786e (detached HEAD)
C:/Users/acami/AppData/Local/Temp/veci-community-authorfix-836df345b0f9460da07018bbb90622a6         f039d00 [codex/community-v1-integration-authorfix]
C:/Users/acami/AppData/Local/Temp/veci-contracts-publish-050-ae81c5d779b94078bcba3e0aa0ccf94b       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-lifecycle-phase2-integration                           1cc26b6 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/community-v1-e2e                                                8147175 [codex/community-v1-e2e]
C:/Users/acami/Desktop/VECI-backend-discovery-candidate                                             b37f792 [feat/backend-discover-canonical-slug]
C:/Users/acami/Desktop/VECI-contracts-release                                                       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI-mobile-business-phase-1                                                 94344a4 [feat/mobile-business-phase-1]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
apps/mobile/package-lock.json
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\business-location-backend

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## codex/fix-business-location-update...origin/main
 M apps/backend/src/modules/business/business.http.test.ts
 M apps/backend/src/modules/business/business.service.test.ts
 M apps/backend/src/modules/business/business.service.ts
?? apps/backend/src/modules/business/business.location.e2e.test.ts
git rev-parse HEAD
da9ce4eda71395534ac0c560c282f81647ce2b37
git rev-parse --verify refs/remotes/origin/main
da9ce4eda71395534ac0c560c282f81647ce2b37
git branch --list --format=%(refname:short)
codex/controlled-dev-release
codex/fix-business-location-update
codex/workflow-approval-checklist
main
git worktree list
C:/Users/acami/Desktop/VECI Landing/release-workflow-2026/monorepo  b9af8b7 [codex/workflow-approval-checklist]
C:/Users/acami/Desktop/VECI Landing/business-location-backend       da9ce4e [codex/fix-business-location-update]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\business-location-edit

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## codex/fix-business-location-edit...origin/main [behind 14]
 M src/components/business/EditBusinessPage.tsx
 M src/components/create/BusinessForm.tsx
 M src/components/location/LocationSelector.tsx
 M src/features/business/business-form.helpers.ts
 M src/features/location/geoapify.provider.ts
 M src/features/location/geoapify.types.ts
 M src/features/location/location.types.ts
 M src/test/business-form.helpers.test.ts
?? src/test/LocationSelector.test.tsx
?? src/test/business-update.location.test.ts
?? src/test/geoapify.provider.test.ts
git rev-parse HEAD
cde86b2c4bd3e2e67acdacaf7c3c5e2d663b6d5f
git rev-parse --verify refs/remotes/origin/main
8f749f035e36d1fc24bbdbd5af7938100466fae6
git branch --list --format=%(refname:short)
add/footer
add/privacy
admin/business
admin/businessPage
analytics
backup/main-before-github-sync
chore/add-pull-request-template
chore/setup-dependabot
ci/checkpoint
codex/business-lifecycle-phase2-integration
codex/community-v1-landing
codex/community-v1-node26
codex/fix-business-location-edit
dicovery/events/business
dicovery/unification
docs/add-security-policy
feat/business-lifecycle-phase2-landing
feat/freelancer-deletion
feature/Seo
feature/admin
feature/adminBuild
feature/adminDashboard
feature/analytics/layout
feature/auth
feature/create/event
feature/discovery
feature/favoritespage
feature/languages
feature/locationMap/business
feature/locationMap/events
feature/publicContent/business
feature/publicContent/events
feature/reset-password
feature/ressetPasword-completed
feature/seurePages/profilePage
feture/reset-password-fixed
fix/adminDashboard
frontend/ci
image/fixing
lenguage/components
main
master
multilenguage/login
my/business/events
privacydatapolicy
pubkicbusinnes/newfields
svgErrors
svgErrors-integrated
testing/logingForm
update/authTypes
update/businesform/toasting
update/businespage
update/business/events/mainpage
update/dicovery/layout
update/discoveryfilter
update/featureCreate/business
update/language/business/events
update/location/businessform
update/publiccontent/events
update/ux
upfate/adminMigration
git worktree list
C:/Users/acami/Desktop/VECI Landing/veci-landing                                      f2e2df5 [svgErrors-integrated]
C:/Users/acami/.codex/worktrees/business-phase2-landing-8000/veci-landing             20a8596 [feat/business-lifecycle-phase2-landing]
C:/Users/acami/.codex/worktrees/business-phase2-landing/veci-landing                  f2e2df5 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-create-landing/landing-community-v1-node26  6fed457 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/community-lifecycle-landing/veci-landing              925e3e1 [codex/community-v1-landing]
C:/Users/acami/.codex/worktrees/eslint10-pr57-validation/veci-landing                 924773a (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-location-edit                            cde86b2 [codex/fix-business-location-edit]
C:/Users/acami/Desktop/VECI Landing/landing-business-phase2-integration               20a8596 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/landing-community-v1-node26                       f5a3e8c [codex/community-v1-node26]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\community-lifecycle-admin

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci---Admin.git
git status --short --branch --untracked-files=all
## codex/community-v1-admin...origin/codex/community-v1-admin
git rev-parse HEAD
307ac54c5404027332123a9135f35d0ada4c4008
git rev-parse --verify refs/remotes/origin/main
e889f46fe02980fea74841b845147cb976745f55
git branch --list --format=%(refname:short)
autorefresh
codex/community-v1-admin
main
master
update/ux
git worktree list
C:/Users/acami/Desktop/VECI Landing/veci-admin                 1489aca [autorefresh]
C:/Users/acami/Desktop/VECI Landing/community-lifecycle-admin  307ac54 [codex/community-v1-admin]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\community-v1-e2e

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## codex/community-v1-e2e...origin/codex/community-v1-e2e
git rev-parse HEAD
8147175bfb034718ad9371fd5e495d95dad6b296
git rev-parse --verify refs/remotes/origin/main
73d5fa74028492a8ec2a65ed8d4ccc0f5e7f4f77
git branch --list --format=%(refname:short)
admin/business
atchitectureUpdate/sharedContacts
businesbuilder/schedule
businessmodel/schedule
checkpoint/attached/events
chore/contracts-release-0.2.0
chore/contracts-release-0.4.0
codex/business-lifecycle-phase2-integration
codex/community-v1-e2e
codex/community-v1-integration
codex/community-v1-integration-authorfix
codex/mobile-phase1-ci
dev
discover/unification
error/handling
event/model/slug
eventslug/public
feat/backend-discover-canonical-slug
feat/business-lifecycle-phase2-backend
feat/business-lifecycle-phase2-mobile
feat/business-shared-contracts
feat/discover-business-filter
feat/events-official-business
feat/favorites-system
feat/freelancer-v1
feat/infinite-scroll-discover
feat/mobile-business-phase-1
feat/react-query-and-create-event-flow
feat/testing-and-ci
featur/BusinessesService/slug
feature/admin
feature/admin-RejectEvent
feature/admingAuth
feature/auth-system
feature/business
feature/business-form-improvements
feature/business-ui-improvements
feature/businessPipeLine
feature/discover-business-email
feature/discover-search-filters
feature/event-analytics-tracking
feature/event-date-ui
feature/event-improvements
feature/event-map-fixand-business-ui
feature/event-user-context-attend-fix
feature/eventLandingPage
feature/frontend-setup
feature/google-login-frontend-completed
feature/landing-page
feature/onboarding
feature/publicDiscovery
feature/publicInfoReturned
feature/rejectEvent-ByAdmin
feature/reset-password
feature/reset-pasword-backend
feature/reset-pasword-flow
feature/signup-Google
feature/slug
feature/sponsored-events
feature/update/discoveryPipeline/business
feature/user-profile
feature/userPlan-businessRate
featureAdmin/refactored
fix-confirmationEmail
fix-frontend-link
fix/admin-routes
fix/adminRoutesImport
fix/clgToDebugg
fix/contracts-clean-build
fix/events-validation-and-types
fix/google-provider-library
fix/google-signin-method
fix/mobile-google-auth
fix/profile-upload-img
fix/register-login
fix/render-typescript-config
fixingResolver
main
packages/unifocation
slug/events/update
stting-onboarding
test/attached/events
update/AdminAuth
update/addRoutingTodiscovery
update/admin-new-endpoints
update/adminAprove
update/auth/typingJwt
update/businessmodel
update/businesvalidationdata
update/clgToDebuggAproveEvent
update/discover
update/event-model
update/events/price/pdf/links
update/featureAdmin/refactored
update/gdpr
update/moderationSystem
update/publicContent/Events
update/publicContent/locationContract
update/publicContent/siximages
update/publicbusinnesdto
update/publicpage
update/readme
update/temporal-userID
update/uploadProfileImg
update/uploadService
update/usersPipeLine/contractunification
updatecontract/publicContent
verification/email/update
git worktree list
C:/Users/acami/Desktop/VECI                                                                         81a2523 [main]
C:/Users/acami/.codex/worktrees/business-phase2-backend/VECI                                        55683b7 [feat/business-lifecycle-phase2-backend]
C:/Users/acami/.codex/worktrees/business-phase2-mobile/VECI                                         55683b7 [feat/business-lifecycle-phase2-mobile]
C:/Users/acami/.codex/worktrees/business-phase2-monorepo/VECI                                       94344a4 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-lifecycle-monorepo/business-lifecycle-phase2-integration  ecabadd [codex/community-v1-integration]
C:/Users/acami/.codex/worktrees/contracts-040-pr/VECI                                               73d5fa7 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/mobile-phase1-ci                                                    a05f0d1 [codex/mobile-phase1-ci]
C:/Users/acami/AppData/Local/Temp/veci-ci-expo-clean-bc23d98a36344c73a86f48bb16db7f38               2e4786e (detached HEAD)
C:/Users/acami/AppData/Local/Temp/veci-community-authorfix-836df345b0f9460da07018bbb90622a6         f039d00 [codex/community-v1-integration-authorfix]
C:/Users/acami/AppData/Local/Temp/veci-contracts-publish-050-ae81c5d779b94078bcba3e0aa0ccf94b       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-lifecycle-phase2-integration                           1cc26b6 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/community-v1-e2e                                                8147175 [codex/community-v1-e2e]
C:/Users/acami/Desktop/VECI-backend-discovery-candidate                                             b37f792 [feat/backend-discover-canonical-slug]
C:/Users/acami/Desktop/VECI-contracts-release                                                       098cf01 (detached HEAD)
C:/Users/acami/Desktop/VECI-mobile-business-phase-1                                                 94344a4 [feat/mobile-business-phase-1]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\contracts-0.7.0-candidate

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## codex/contracts-0.7.0-release-candidate
git rev-parse HEAD
fa9ecea91a044a271592c771dd3010dba91b4750
git rev-parse --verify refs/remotes/origin/main
6da191e354acb3a577003f503b53bb9cd6646a01
git branch --list --format=%(refname:short)
codex/business-location-update
codex/contracts-0.7.0-release-candidate
codex/veci-be-001
codex/veci-mob-001
docs/update-project-documentation
feat/freelancer-deletion
feat/freelancer-v1
feat/secure-password-change
fix/freelancer-approval-reset
fix/password-recovery-security
main
git worktree list
C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo          c815db8 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/veci-be/monorepo               6da191e [codex/veci-be-001]
C:/Users/acami/.codex/worktrees/veci-mob/monorepo              6da191e [codex/veci-mob-001]
C:/Users/acami/Desktop/VECI Landing/contracts-0.7.0-candidate  fa9ecea [codex/contracts-0.7.0-release-candidate]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\landing-business-phase2-integration

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## codex/business-lifecycle-phase2-integration...origin/main [behind 40]
 M src/app/[locale]/business/[slug]/page.tsx
 M src/components/business/businessPublicPage/BusinessPricing.tsx
 M src/test/business-detail-display.test.tsx
git rev-parse HEAD
20a8596a8ceee996416ccf3c3d0bd02d3e85db7c
git rev-parse --verify refs/remotes/origin/main
8f749f035e36d1fc24bbdbd5af7938100466fae6
git branch --list --format=%(refname:short)
add/footer
add/privacy
admin/business
admin/businessPage
analytics
backup/main-before-github-sync
chore/add-pull-request-template
chore/setup-dependabot
ci/checkpoint
codex/business-lifecycle-phase2-integration
codex/community-v1-landing
codex/community-v1-node26
codex/fix-business-location-edit
dicovery/events/business
dicovery/unification
docs/add-security-policy
feat/business-lifecycle-phase2-landing
feat/freelancer-deletion
feature/Seo
feature/admin
feature/adminBuild
feature/adminDashboard
feature/analytics/layout
feature/auth
feature/create/event
feature/discovery
feature/favoritespage
feature/languages
feature/locationMap/business
feature/locationMap/events
feature/publicContent/business
feature/publicContent/events
feature/reset-password
feature/ressetPasword-completed
feature/seurePages/profilePage
feture/reset-password-fixed
fix/adminDashboard
frontend/ci
image/fixing
lenguage/components
main
master
multilenguage/login
my/business/events
privacydatapolicy
pubkicbusinnes/newfields
svgErrors
svgErrors-integrated
testing/logingForm
update/authTypes
update/businesform/toasting
update/businespage
update/business/events/mainpage
update/dicovery/layout
update/discoveryfilter
update/featureCreate/business
update/language/business/events
update/location/businessform
update/publiccontent/events
update/ux
upfate/adminMigration
git worktree list
C:/Users/acami/Desktop/VECI Landing/veci-landing                                      f2e2df5 [svgErrors-integrated]
C:/Users/acami/.codex/worktrees/business-phase2-landing-8000/veci-landing             20a8596 [feat/business-lifecycle-phase2-landing]
C:/Users/acami/.codex/worktrees/business-phase2-landing/veci-landing                  f2e2df5 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-create-landing/landing-community-v1-node26  6fed457 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/community-lifecycle-landing/veci-landing              925e3e1 [codex/community-v1-landing]
C:/Users/acami/.codex/worktrees/eslint10-pr57-validation/veci-landing                 924773a (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-location-edit                            cde86b2 [codex/fix-business-location-edit]
C:/Users/acami/Desktop/VECI Landing/landing-business-phase2-integration               20a8596 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/landing-community-v1-node26                       f5a3e8c [codex/community-v1-node26]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\landing-community-create-e2e

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## codex/community-creation-landing
git rev-parse HEAD
42c25d6085c48ed59f34846d506eafc9251d7a11
git rev-parse --verify refs/remotes/origin/main
35d5bba41998d47db5f07503b63ffa7c1521de4f
git branch --list --format=%(refname:short)
codex/community-creation-landing
main
git worktree list
C:/Users/acami/Desktop/VECI Landing/landing-community-create-e2e  42c25d6 [codex/community-creation-landing]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\landing-community-v1-node26

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## codex/community-v1-node26...origin/codex/community-v1-node26
 M AGENTS.md
git rev-parse HEAD
f5a3e8c3bded8b09939f0b46372ecb4e3efacda5
git rev-parse --verify refs/remotes/origin/main
8f749f035e36d1fc24bbdbd5af7938100466fae6
git branch --list --format=%(refname:short)
add/footer
add/privacy
admin/business
admin/businessPage
analytics
backup/main-before-github-sync
chore/add-pull-request-template
chore/setup-dependabot
ci/checkpoint
codex/business-lifecycle-phase2-integration
codex/community-v1-landing
codex/community-v1-node26
codex/fix-business-location-edit
dicovery/events/business
dicovery/unification
docs/add-security-policy
feat/business-lifecycle-phase2-landing
feat/freelancer-deletion
feature/Seo
feature/admin
feature/adminBuild
feature/adminDashboard
feature/analytics/layout
feature/auth
feature/create/event
feature/discovery
feature/favoritespage
feature/languages
feature/locationMap/business
feature/locationMap/events
feature/publicContent/business
feature/publicContent/events
feature/reset-password
feature/ressetPasword-completed
feature/seurePages/profilePage
feture/reset-password-fixed
fix/adminDashboard
frontend/ci
image/fixing
lenguage/components
main
master
multilenguage/login
my/business/events
privacydatapolicy
pubkicbusinnes/newfields
svgErrors
svgErrors-integrated
testing/logingForm
update/authTypes
update/businesform/toasting
update/businespage
update/business/events/mainpage
update/dicovery/layout
update/discoveryfilter
update/featureCreate/business
update/language/business/events
update/location/businessform
update/publiccontent/events
update/ux
upfate/adminMigration
git worktree list
C:/Users/acami/Desktop/VECI Landing/veci-landing                                      f2e2df5 [svgErrors-integrated]
C:/Users/acami/.codex/worktrees/business-phase2-landing-8000/veci-landing             20a8596 [feat/business-lifecycle-phase2-landing]
C:/Users/acami/.codex/worktrees/business-phase2-landing/veci-landing                  f2e2df5 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-create-landing/landing-community-v1-node26  6fed457 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/community-lifecycle-landing/veci-landing              925e3e1 [codex/community-v1-landing]
C:/Users/acami/.codex/worktrees/eslint10-pr57-validation/veci-landing                 924773a (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-location-edit                            cde86b2 [codex/fix-business-location-edit]
C:/Users/acami/Desktop/VECI Landing/landing-business-phase2-integration               20a8596 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/landing-community-v1-node26                       f5a3e8c [codex/community-v1-node26]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\release-workflow-2026\admin-clean

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci---Admin.git
git status --short --branch --untracked-files=all
## codex/controlled-dev-release
git rev-parse HEAD
56cc2e633196f5b2e0398eaa5935de35e7baeaf3
git rev-parse --verify refs/remotes/origin/main
e889f46fe02980fea74841b845147cb976745f55
git branch --list --format=%(refname:short)
codex/controlled-dev-release
main
git worktree list
C:/Users/acami/Desktop/VECI Landing/release-workflow-2026/admin-clean  56cc2e6 [codex/controlled-dev-release]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\release-workflow-2026\landing

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## codex/controlled-dev-release
 M AGENTS.md
git rev-parse HEAD
d650667ab7b7ab124bdb5fca6ebb825cfbef4309
git rev-parse --verify refs/remotes/origin/main
cde86b2c4bd3e2e67acdacaf7c3c5e2d663b6d5f
git branch --list --format=%(refname:short)
codex/controlled-dev-release
main
git worktree list
C:/Users/acami/Desktop/VECI Landing/release-workflow-2026/landing  d650667 [codex/controlled-dev-release]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\release-workflow-2026\monorepo

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## codex/workflow-approval-checklist...origin/main [ahead 1]
git rev-parse HEAD
b9af8b75450bfe9b220423f2b1493a5e29d9a10e
git rev-parse --verify refs/remotes/origin/main
da9ce4eda71395534ac0c560c282f81647ce2b37
git branch --list --format=%(refname:short)
codex/controlled-dev-release
codex/fix-business-location-update
codex/workflow-approval-checklist
main
git worktree list
C:/Users/acami/Desktop/VECI Landing/release-workflow-2026/monorepo  b9af8b7 [codex/workflow-approval-checklist]
C:/Users/acami/Desktop/VECI Landing/business-location-backend       da9ce4e [codex/fix-business-location-update]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\veci-admin

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci---Admin.git
git status --short --branch --untracked-files=all
## autorefresh
 M src/features/auth/context/AuthProvider.tsx
git rev-parse HEAD
1489aca2597269d6f2be47bce928b84c29a51500
git rev-parse --verify refs/remotes/origin/main
e889f46fe02980fea74841b845147cb976745f55
git branch --list --format=%(refname:short)
autorefresh
codex/community-v1-admin
main
master
update/ux
git worktree list
C:/Users/acami/Desktop/VECI Landing/veci-admin                 1489aca [autorefresh]
C:/Users/acami/Desktop/VECI Landing/community-lifecycle-admin  307ac54 [codex/community-v1-admin]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\VECI-DEV\landing

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## codex/business-location-edit...origin/codex/business-location-edit
git rev-parse HEAD
19b7816e07e82e692af57b9418b22777d9bf048d
git rev-parse --verify refs/remotes/origin/main
cde86b2c4bd3e2e67acdacaf7c3c5e2d663b6d5f
git branch --list --format=%(refname:short)
codex/business-location-edit
main
git worktree list
C:/Users/acami/Desktop/VECI Landing/VECI-DEV/landing  19b7816 [codex/business-location-edit]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\VECI-DEV\monorepo

~~~text
git remote get-url origin
https://github.com/NRDS92/VECI---Latin-Community-Hub-.git
git status --short --branch --untracked-files=all
## feat/freelancer-deletion
?? .agents/skills/veci-admin-engineering/SKILL.md
?? .agents/skills/veci-backend-engineering/SKILL.md
?? .agents/skills/veci-contracts-management/SKILL.md
?? .agents/skills/veci-integration/SKILL.md
?? .agents/skills/veci-mobile-ux/SKILL.md
?? .agents/skills/veci-task-handoff/SKILL.md
?? .agents/skills/veci-web-ux/SKILL.md
?? AGENTS.md
?? apps/backend/AGENTS.md
?? apps/mobile/AGENTS.md
?? docs/engineering/CONTRACTS_POLICY.md
?? docs/engineering/DESIGN_SYSTEM_POLICY.md
?? docs/engineering/DEVELOPMENT_ENVIRONMENTS.md
?? docs/engineering/INTEGRATION_PROTOCOL.md
?? docs/engineering/PRODUCT_RULES.md
?? docs/engineering/TASK_REGISTRY.md
?? packages/contracts/AGENTS.md
?? scripts/veci-preflight.mjs
git rev-parse HEAD
c815db8745d2713eb374abb2e56ed7b8e361236c
git rev-parse --verify refs/remotes/origin/main
6da191e354acb3a577003f503b53bb9cd6646a01
git branch --list --format=%(refname:short)
codex/business-location-update
codex/contracts-0.7.0-release-candidate
codex/veci-be-001
codex/veci-mob-001
docs/update-project-documentation
feat/freelancer-deletion
feat/freelancer-v1
feat/secure-password-change
fix/freelancer-approval-reset
fix/password-recovery-security
main
git worktree list
C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo          c815db8 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/veci-be/monorepo               6da191e [codex/veci-be-001]
C:/Users/acami/.codex/worktrees/veci-mob/monorepo              6da191e [codex/veci-mob-001]
C:/Users/acami/Desktop/VECI Landing/contracts-0.7.0-candidate  fa9ecea [codex/contracts-0.7.0-release-candidate]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
apps/landing/package-lock.json
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI Landing\veci-landing

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## svgErrors-integrated...origin/svgErrors-integrated
 M src/components/business/EditBusinessPage.tsx
 M src/components/create/EventForm.tsx
 M src/features/account/favorites/account.service.ts
 M src/features/account/favorites/account.types.ts
 M src/features/account/favorites/useMyBusinesses.ts
 M src/features/business/business.service.ts
 M src/features/business/business.types.ts
?? src/test/business-owner-flows.test.tsx
git rev-parse HEAD
f2e2df562ae58a9bf53d1259cdea205942946a3d
git rev-parse --verify refs/remotes/origin/main
8f749f035e36d1fc24bbdbd5af7938100466fae6
git branch --list --format=%(refname:short)
add/footer
add/privacy
admin/business
admin/businessPage
analytics
backup/main-before-github-sync
chore/add-pull-request-template
chore/setup-dependabot
ci/checkpoint
codex/business-lifecycle-phase2-integration
codex/community-v1-landing
codex/community-v1-node26
codex/fix-business-location-edit
dicovery/events/business
dicovery/unification
docs/add-security-policy
feat/business-lifecycle-phase2-landing
feat/freelancer-deletion
feature/Seo
feature/admin
feature/adminBuild
feature/adminDashboard
feature/analytics/layout
feature/auth
feature/create/event
feature/discovery
feature/favoritespage
feature/languages
feature/locationMap/business
feature/locationMap/events
feature/publicContent/business
feature/publicContent/events
feature/reset-password
feature/ressetPasword-completed
feature/seurePages/profilePage
feture/reset-password-fixed
fix/adminDashboard
frontend/ci
image/fixing
lenguage/components
main
master
multilenguage/login
my/business/events
privacydatapolicy
pubkicbusinnes/newfields
svgErrors
svgErrors-integrated
testing/logingForm
update/authTypes
update/businesform/toasting
update/businespage
update/business/events/mainpage
update/dicovery/layout
update/discoveryfilter
update/featureCreate/business
update/language/business/events
update/location/businessform
update/publiccontent/events
update/ux
upfate/adminMigration
git worktree list
C:/Users/acami/Desktop/VECI Landing/veci-landing                                      f2e2df5 [svgErrors-integrated]
C:/Users/acami/.codex/worktrees/business-phase2-landing-8000/veci-landing             20a8596 [feat/business-lifecycle-phase2-landing]
C:/Users/acami/.codex/worktrees/business-phase2-landing/veci-landing                  f2e2df5 (detached HEAD)
C:/Users/acami/.codex/worktrees/community-create-landing/landing-community-v1-node26  6fed457 [feat/freelancer-deletion]
C:/Users/acami/.codex/worktrees/community-lifecycle-landing/veci-landing              925e3e1 [codex/community-v1-landing]
C:/Users/acami/.codex/worktrees/eslint10-pr57-validation/veci-landing                 924773a (detached HEAD)
C:/Users/acami/Desktop/VECI Landing/business-location-edit                            cde86b2 [codex/fix-business-location-edit]
C:/Users/acami/Desktop/VECI Landing/landing-business-phase2-integration               20a8596 [codex/business-lifecycle-phase2-integration]
C:/Users/acami/Desktop/VECI Landing/landing-community-v1-node26                       f5a3e8c [codex/community-v1-node26]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI-WORKSPACE\admin

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci---Admin.git
git status --short --branch --untracked-files=all
## feat/freelancer-v1...origin/feat/freelancer-v1
 M AGENTS.md
git rev-parse HEAD
b33fa27d6353874b5440012c84b45933636f8bb0
git rev-parse --verify refs/remotes/origin/main
693660004771f174b4d41d73486ba117bedcbd87
git branch --list --format=%(refname:short)
docs/update-project-documentation
feat/freelancer-v1
main
git worktree list
C:/Users/acami/Desktop/VECI-WORKSPACE/admin  b33fa27 [feat/freelancer-v1]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/ci.yml
AGENTS.md
package-lock.json
~~~

## C:\Users\acami\Desktop\VECI-WORKSPACE\landing

~~~text
git remote get-url origin
https://github.com/NRDS92/Veci-web-app.git
git status --short --branch --untracked-files=all
## feat/freelancer-v1...origin/feat/freelancer-v1
 M AGENTS.md
git rev-parse HEAD
59c76712581d3617344df82bb4958bc70ae29bc8
git rev-parse --verify refs/remotes/origin/main
c737fde4f274969e26ccfe630ec09657b8ec2613
git branch --list --format=%(refname:short)
codex/veci-web-001
docs/update-project-documentation
feat/freelancer-v1
feat/password-change-ui
main
git worktree list
C:/Users/acami/Desktop/VECI-WORKSPACE/landing     59c7671 [feat/freelancer-v1]
C:/Users/acami/.codex/worktrees/veci-web/landing  c737fde [codex/veci-web-001]
git ls-files *AGENTS.md *SKILL.md *lock.json *lock.yaml .github/workflows/*
.github/workflows/frontend-ci.yml
AGENTS.md
package-lock.json
~~~
