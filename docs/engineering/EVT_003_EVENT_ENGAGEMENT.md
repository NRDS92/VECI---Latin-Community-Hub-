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

## ANA-001 consent copy for Privacy and Security review

ANA-001 replaces the earlier domain-specific proposal with one optional, versioned choice covering Events, Businesses and Communities. Existing terms acceptance and earlier consent records do not establish this consent. The following copy is a review draft. Confirm whether independent review requires separate choices before enabling collection.

**English.** Audience Analytics is optional. If you agree, VECI uses the nationality you choose to share, your profile city, and eligible activity from the past 12 months to help authorized Event, Business and Community managers improve what they offer. Only aggregate statistics are shared with those managers. They do not receive individual demographic information. You can withdraw in Privacy Settings at any time and keep using VECI if you decline or withdraw. Read the Privacy Policy. Accept Audience Analytics / Decline.

**Español.** El análisis de audiencias es opcional. Si aceptas, VECI utiliza la nacionalidad que decidas compartir, la ciudad de tu perfil y la actividad elegible de los últimos 12 meses para ayudar a los responsables autorizados de eventos, negocios y comunidades a mejorar lo que ofrecen. Esos responsables solo reciben estadísticas agregadas. No reciben datos demográficos individuales. Puedes retirar tu consentimiento en la configuración de privacidad en cualquier momento y seguir usando VECI si rechazas o retiras el consentimiento. Consulta la política de privacidad. Aceptar el análisis de audiencias / Rechazar.

**Deutsch.** Die Zielgruppenanalyse ist freiwillig. Wenn du zustimmst, verwendet VECI die Staatsangehörigkeit, die du angeben möchtest, den Wohnort in deinem Profil und berücksichtigungsfähige Aktivitäten der letzten zwölf Monate. Damit können berechtigte Verantwortliche für Veranstaltungen, Unternehmen und Communitys ihre Angebote verbessern. Sie erhalten ausschließlich zusammengefasste Statistiken und keine individuellen demografischen Angaben. Du kannst deine Einwilligung jederzeit in den Datenschutzeinstellungen widerrufen und VECI auch ohne Einwilligung weiter nutzen. Lies die Datenschutzerklärung. Zielgruppenanalyse akzeptieren / Ablehnen.

Before approval, connect the policy link to the localized privacy route and document the first eligible interaction after acceptance, retention expiry, treatment of previously released aggregates, consent withdrawal, nationality removal and account deletion. Validate inference protections using sequences of changing and overlapping cohorts before publishing any demographic buckets.

### Isolated release and index verification

The profile advertises the unified policy and assigned country-code options only in isolated test mode. The authorized Event endpoint keeps its original response by default. In isolated mode an explicit audience request adds fixed, suppressed indicators for both cohorts and both dimensions. The response carries no demographic counts, percentages, coverage, or subgroup labels. It does not execute the internal demographic query. This makes the demographic portion invariant under withdrawals, profile edits, added filters, and repeated requests while release safety is unresolved.

In MongoDB 8.2.6, the Event audience test loaded 3,000 synthetic interactions, including 300 in range with joined profiles. The existing Event/user/action index examined 3,000 documents at the source cursor. An isolated Event/action/creation-time index examined 300 and returned identical aggregates, including 240 eligible profiles. This compares hinted plans and measures source-cursor documents, not total server work or production latency. The candidate index was provisioned only in disposable MongoDB. Before production activation, verify an unhinted plan and index rollout on the target topology and establish acceptable limits for skewed events and high-cardinality city groups.

The existing dashboard can render returned approved aggregate buckets. A positive release decision, a reviewed disclosure policy with a composition bound across cohorts and time, and adversarial tests of any nonempty release are still required. Until those conditions are met, production continues to return engagement only and the dashboard displays demographics as unavailable.

### ANA-001 nonempty disclosure review

This revision adds a synthetic, single-snapshot nationality release. The published country allowlist must be fixed without consulting the histogram. The evaluator emits the complete fixed list only when each listed bucket has at least five members and the combined withheld remainder has at least ten. Otherwise it withholds the entire distribution, including coverage and subgroup keys. It treats the denominator as already known to the organizer. It publishes only visitor nationality. The attendee cohort and residence dimensions are suppressed. Tests hold the returned counts, percentages and known total constant while reallocating the entire remainder between withheld categories.

The first evaluation spends the isolated review slot even if suppressed. Repeated reads reuse the same result. The slot is tied to one Event. Retirement permanently disables that slot. The authenticated organizer route checks Event management permissions before reading the registered synthetic result. No production code provisions a release, and the fixture can be installed only with the explicit test configuration. The registry is process-local test infrastructure. This is not a durable release budget, cross-domain overlap registry, or a proof against external facts about a cohort. Exact outputs remain sensitive to auxiliary knowledge, and two independent publication slots could be combined. Do not enable this evaluator for live cohorts on the strength of the synthetic evidence.

The real account service was tested against an isolated replica set. Withdrawal removes a participant from future counts. Reacceptance requires a new eligible interaction. Account deletion removes the User and the participation edge in the existing transaction. Retiring a synthetic publication stops future delivery; it cannot erase a response already collected by an organizer. Before real publication, implement and independently review budget persistence, overlap accounting, and invalidation on withdrawal, deletion, and expiration across every serving process.

#### Deployment audit and approval

The Backend startup requires a transaction-capable MongoDB topology and checks declared indexes. The production readiness probe alone does not establish the running MongoDB version, complete index inventory, or the chosen audience plan. A database operator with an approved read-only session should capture the server version and transaction topology, then run getIndexes on the Event Analytics and User collections and a queryPlanner-only explain for the scoped Event/action/createdAt aggregation. Omit credentials, connection strings, sample documents, and identifiers from attached evidence. Do not use executionStats or create an index against production for this review. Compare the observed winning plan with the 3,000-interaction disposable MongoDB result above. Provisioning a new production index requires its own normal rollout approval.

Keep PR #110 in draft. Ask the designated independent Privacy reviewer to record the consent scope, localized policy copy, purpose, retention, withdrawal, deletion, and treatment of prior releases. Ask the designated Security reviewer to record acceptance of the threat model, exact leakage, overlap and invalidation controls, organizer authorization tests, and sanitized target query-plan evidence. Attach the decisions and evidence to the same draft. If unified consent needs separate purposes or exact counts cannot meet the disclosure policy, record the required change before activation. CI is a separate merge condition. Do not mark the draft ready or activate processing until the required reviews and the nonempty end-to-end acceptance are complete.

### Durable single-disclosure accounting

The isolated organizer path now consumes one immutable global MongoDB slot, regardless of Event, domain, cohort, process, or deployment identity. Independent clients contend on the built-in unique _id index. The marker contains only a constant identifier and the spent or retired state. It has no expiry and is independent of the consent-policy version. A failed or ambiguous insert returns suppression. The winning process discards its fixture after one delivery. All subsequent requests return suppression. A separate flag or process configuration does not create another slot in the same database.

Withdrawal, changes to nationality or residence city, and account deletion retire the slot before the isolated mutation proceeds. This is intentionally conservative. Even a failed mutation can retire the entire slot. The database order determines whether a claim or retirement wins. Data already authorized for delivery cannot be recalled. There is no demographic payload in the ledger or reusable result cache. After restoration or migration, a missing fence cannot be treated as evidence of an unused budget. Deployment-wide correctness depends on every candidate sharing the same authoritative database and restoring or explicitly retiring the marker before serving any candidate.

This proves at most one isolated release from the same authoritative database, including multiple candidate events and reconnects. It does not establish a general multi-publication privacy budget or protection against arbitrary auxiliary facts about an exact-count cohort. An initial profile mutation may retire the isolated budget before the first release. The positive path remains enabled only for explicitly installed synthetic fixtures and is not a live-data release policy.

#### Exact read-only database commands

Run these in mongosh after selecting the already authorized production application database using the approved operator connection. Keep the output to version, topology indicators, index metadata, and winning plan stages. Do not copy connection details or full server replies.

```javascript
const hello = db.adminCommand({ hello: 1 });
printjson({
  serverVersion: db.version(),
  replicaSet: Boolean(hello.setName),
  sharded: hello.msg === "isdbgrid",
  sessionsEnabled: Number.isInteger(hello.logicalSessionTimeoutMinutes)
});
for (const name of ["eventanalytics", "users", "audience_release_fences"]) {
  const exists = db.getCollectionNames().includes(name);
  printjson({ collection: name, exists, indexes: exists
    ? db.getCollection(name).getIndexes().map(({ name, key, unique }) => ({ name, key, unique: Boolean(unique) }))
    : [] });
}
const now = new Date();
const cutoff = new Date(now);
const day = cutoff.getUTCDate();
cutoff.setUTCDate(1);
cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
const monthEnd = new Date(cutoff);
monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1, 0);
cutoff.setUTCDate(Math.min(day, monthEnd.getUTCDate()));
const plan = db.getCollection("eventanalytics").explain("queryPlanner").aggregate([
  { $match: { eventId: ObjectId("000000000000000000000001"), action: "view",
    createdAt: { $gte: cutoff, $lte: now } } },
  { $group: { _id: "$userId", lastInteraction: { $max: "$createdAt" } } },
  { $lookup: {
    from: "users", localField: "_id", foreignField: "_id",
    let: { interaction: "$lastInteraction" },
    pipeline: [
      { $match: {
        accountStatus: "active", "audienceAnalyticsConsent.status": "accepted",
        "audienceAnalyticsConsent.version": "ana-001-review",
        "audienceAnalyticsConsent.withdrawnAt": null,
        "audienceAnalyticsConsent.grantedAt": { $type: "date" },
        $expr: { $lte: ["$audienceAnalyticsConsent.grantedAt", "$$interaction"] }
      } },
      { $project: { _id: 0, nationality: { $ifNull: ["$nationalityCountryCode", null] },
        residenceCity: { $ifNull: ["$cityId", null] } } }
    ], as: "profile"
  } },
  { $unwind: "$profile" },
  { $facet: {
    eligible: [{ $count: "count" }],
    nationalities: [{ $group: { _id: "$profile.nationality", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } }, { $limit: 250 }],
    residenceCities: [{ $group: { _id: "$profile.residenceCity", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } }, { $limit: 25 }]
  } }
], { maxTimeMS: 3000 });
function showWinningPlan(node) {
  if (!node || typeof node !== "object") return;
  if (node.stage) printjson({ stage: node.stage, indexName: node.indexName });
  for (const [key, value] of Object.entries(node)) {
    if (!["filter", "indexBounds", "parsedQuery", "rejectedPlans"].includes(key)) showWinningPlan(value);
  }
}
showWinningPlan(plan.queryPlanner?.winningPlan ?? plan.stages?.find((stage) => stage.$cursor)?.$cursor.queryPlanner?.winningPlan);
```

Record whether the candidate Event/action/time index exists and show whether the planner selects an Event-scoped indexed plan. Absence of the ledger collection is expected in production before activation. Run the same plan with action attend if the planner differs by action. Report a missing plan or shard-specific plan explicitly. Do not use executionStats, load tests, createIndexes, or any writes during this audit.

Independent Privacy review must decide whether any exact count and known denominator is acceptable given external information about the cohort, and approve consent, purpose scope, retention, withdrawal, deletion, and prior-disclosure treatment. Independent Security review must accept the race boundaries, single authoritative database and restore protocol, deployment disablement, authorized access tests, and sanitized planner evidence. Record both decisions on draft PR #110. Do not mark the draft ready or activate processing solely because CI passes.

### Counts-only recurring candidate

The new opt-in Contract contains only visible category counts and labels. It contains neither fractions nor demographic totals. The original strict engagement and prior audience response shapes are unchanged. The production endpoint still serves the original engagement response, and the isolated counts negotiation defaults to suppression.

The scheduled synthetic evaluator consumes one slot per UTC day across all scopes and stores only the most recent day and the end of the last spent ordinal range. It accepts a later slot only if the entire range follows the previous range in one immutable, shared synthetic population. Unsafe attempts spend the slot. The result can expose one independent cohort and dimension per certified range. Every emitted category meets the five-person floor, and at least ten people stay in a complementary withheld remainder. The tests exercise concurrent candidates, overlapping ranges, reconnects, and successive nonempty releases in different dimensions. Neither counts nor individual records enter the ledger. The existing retirement marker supersedes scheduled releases.

Production does not have a certified, stable partition source across all three domains. In particular, changing a cohort label, relying on the next day, or separating overlapping visitors and attendees does not establish disjointness. The current draft therefore never schedules or publishes nonempty production results. Product has approved Option A. Withhold an entire distribution whenever disclosure safety cannot be established. This approval settles the product scope, including the absence of a publishable result for uncertified real cohorts. Privacy and Security must approve the partition provenance or another reviewed disclosure mechanism, the treatment of auxiliary information, and withdrawal and restore behavior. The database operator still needs to attach the sanitized index inventory and planner-only evidence using the commands above.


### Final product acceptance and independent handoff

The Product Owner approved Option A from draft head `b1ab7568c89d797bfa6befeef3c84e97b5e1f1f8`. The counts-only Web view provides a localized privacy-unavailable state, with no number for a suppressed distribution. The standard engagement response remains operational. Honor unified consent, withdrawal, deletion, and retention. A production refresh must withhold every distribution for which the evidence is insufficient. Product scope is complete.

The infrastructure administrator provided the sanitized index inventory and planner-only evidence recorded below. Independent Privacy and Security reviewers must record their decisions in the draft. They must explicitly approve any positive release under the documented threat model, or confirm that production remains withheld. Until reviews are complete, leave the draft unmerged and the production gate disabled.

After required approvals and CI, merge Backend and Contracts through the existing pipeline and verify the automatic Render deployment. Keep Web local for owner acceptance against that API. Open the Web PR only after owner acceptance, then follow its CI, merge, and automatic Vercel deployment gates.


### Production inventory and initial winning plans

Evidence supplied by the VECI infrastructure administrator for PR #110. MongoDB reported version `8.0.40-patch-1d3ae863dea`, replica set present, no sharding, and sessions enabled.

| Collection | Index | Keys | Unique |
| --- | --- | --- | --- |
| eventanalytics | _id_ | _id: 1 | yes |
| eventanalytics | eventId_1_userId_1_action_1 | eventId: 1, userId: 1, action: 1 | yes |
| users | _id_ | _id: 1 | yes |
| users | email_1 | email: 1 | yes |
| users | accountStatus_1 | accountStatus: 1 | no |
| users | passwordResetToken_1 | passwordResetToken: 1 | no |

The `audience_release_fences` collection and the proposed non-unique `eventId_1_action_1_createdAt_1` index were absent, as expected before rollout.

For both view and attend with a synthetic Event identifier, the initial winning plan reported GROUP, FETCH, and IXSCAN using `eventId_1_userId_1_action_1`. The plan constrained eventId and action, spanned MinKey to MaxKey on userId, and evaluated createdAt in FETCH. No COLLSCAN appeared in the extracted plan. The operator adapted the shell commands for mongosh compatibility. This was queryPlanner-only evidence. It does not measure production latency, documents examined, or downstream aggregation work. The operator reported no production document reads, executionStats, writes, index builds, or load tests. The baseline production evidence requirement is complete.

### Candidate index rollout and review gates

The EventAnalytics model declares the additional non-unique Event/action/createdAt index. EventAnalytics already participates in the existing startup index provisioner. The unique Event/user/action index remains required and must be preserved. An approved deployment of this revision can build the new index even with demographic processing disabled. Keep the draft unmerged until the administrator explicitly authorizes production index creation and the independent review gates are satisfied.

Before deployment, the administrator should decide whether to build the index through normal Backend startup or pre-provision the exact same named non-unique index during an approved window. Allow for index build resource usage and verify Render readiness. After rollout, collect a read-only index inventory and unhinted queryPlanner output for both actions. Verify the range bounds on createdAt and retain the existing unique index. If the build or readiness fails, use the existing release rollback procedure. Any removal of the new index needs separate authorization.

Independent Privacy review must record the acceptable exact-count disclosure boundary, consent and withdrawal/deletion treatment. Independent Security review must record acceptance of the authorization, release accounting, restore and race controls, and rollout evidence. Submit both decisions on the exact draft revision. Demographic processing stays disabled while they are pending.
