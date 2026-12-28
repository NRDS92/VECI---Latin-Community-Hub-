# EVT-003 Event engagement and organizer analytics

## Production evidence and rollout

The read-only attendance OPTIONS request from the production Web origin returned 204 and allowed the origin and Authorization header. It omitted Access-Control-Allow-Credentials. The old Event Hero used credentialed fetch and omitted the bearer token required by the Event route. The existing Web API interceptor reads the session token and supplies the expected Bearer header. Mobile already uses that authentication pattern.

Legacy view writes incremented stats.views but returned only success, and the Web Event Hero initialized its counters to zero without loading Event status. The corrected Event Hero reads public status and uses the returned persisted counts. Legacy attendance keeps the success and message fields. Cancellation uses DELETE on the same attendance resource. The existing Event detail GET carries the current user's attendance state.

The production verification here is read-only. Render application logs and authenticated browser verification require an authorized Render session and production test account. Production returned 404 for the organizer analytics route before the candidate was deployed. The anonymous view limit is one accepted request per source address and Event per minute per running API process. It is an abuse control. Anonymous requests create no per-person analytics edge. A distributed deployment would need a shared rate budget to enforce that window across instances.

## Organizer resource

GET /api/v1/events/:id/analytics requires a bearer token. It applies the canonical Event management check on every request and returns private, no-store responses. The resource uses existing Event, Publication and EventAnalytics data. The response has success and data. Data contains:

- event with id, title and publicationStatus, where null means no Publication was found.
- totalViews from the stored Event counter. Historical counter quality reflects prior tracking. This count cannot separate historical anonymous, authenticated and duplicate activity.
- uniqueAuthenticatedViewers from distinct currently retained authenticated view edges.
- currentConfirmedAttendees from distinct currently retained attendance edges. These represent confirmed intentions.
- authenticatedAttendanceConversionRate as the fraction of retained authenticated viewers who currently have an attendance edge for the same Event. It is null for an empty viewer cohort. Attendees without a recorded authenticated view belong outside the numerator and denominator.
- timeline with from and timezone for the current UTC day and preceding 29 UTC days. retainedHistory contains first authenticated views and still-confirmed attendance edges by creation day. recordedDays contains prospective UTC daily counts of anonymous views, authenticated views, new confirmations and voluntary cancellations. Missing days show no recorded activity. Historical anonymous daily counts and cancelled dates are unavailable.

The additive shared schema validates the strict success envelope. The existing Event detail schema stays compatible. EventEngagementDay contains aggregate-only rows updated inside the same transactions as attendance and view writes. Its required unique index is on Event ID and UTC day. The dashboard reads these recorded counters. It displays the remaining historical and demographic coverage limits explicitly.

## Demographics review proposal

User Profile already stores residence as cityId. Nationality has no structured field. The proposed profile field is optional self-declared nationalityCountryCode, validated against the ISO 3166-1 alpha-2 country registry. Residence uses the existing cityId representation. Treat absent, declined, or unresolved values as undisclosed. Establish the data controller's purpose and legal basis before implementing demographic collection or reusing profile fields for analytics. Optional, granular and revocable consent is a candidate for privacy review. Explain the specific organizer aggregation purpose, retention, withdrawal, deletion and access in the privacy notice and at the collection point. [GDPR Articles 5, 6, 7 and 13](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/)

A starting review proposal is to suppress demographic results for cohorts smaller than ten and suppress any bucket below ten, including undisclosed. Use complementary suppression and fixed reporting cohorts so totals, subsets or repeated requests cannot reveal small cells. Review a proposed 90-day post-Event retention period before release. Purge user-linked demographic inputs on deletion or withdrawal, recompute affected aggregates and remove snapshots that fail suppression. Organizers receive aggregates only. Historical demographic attributes cannot be reconstructed from current user profiles or inferred from names, language, IP addresses or photographs.

## EVT-003-B audience data

The live organizer endpoint still returns the strict engagement-only response. A separate aggregate response contract exists for development, and the Web dashboard shows its unavailable state when the response has no audience section. The release does not read or store nationality, consent, or demographic snapshots.

The proposed collection design uses optional self-declared nationality, the canonical profile cityId, and a separate versioned opt-in. An interaction is eligible only if it took place on or after the current consent grant and within the approved retention window. Any future read must exclude withdrawn or deleted profiles. A fresh grant after withdrawal creates a new eligibility boundary. A profile edit would change which category a user contributes to in future eligible aggregates, because the design reads the current profile and does not retain historical demographic attributes. No past interaction acquires eligibility solely because a user edits their profile or opts in later.

The aggregate response contract rejects individual fields and published counts below five. This is a shape check. Before enabling processing, the Backend must independently enforce complementary suppression and show that repeated observations, viewer/attendee comparisons, coverage indicators, percentages, and the existing exact engagement totals cannot reveal protected counts. Approve the release policy and validate it with synthetic sequences that include changes to a single profile, withdrawal, deletion, and expiration.

Production activation also requires approval of the purpose, consent language and version, localized disclosure, 12-month retention rule, and withdrawal and deletion handling. The engagement-only endpoint remains available while those gates are pending.
