# Confirmed product decisions

These are the decisions supplied for this phase. Evaluate implementation conformance separately.

- Communities are independent entities. MVP excludes Community hierarchies.
- A VECI administrator approves Community creation. Existing platform Event moderation remains enforced.
- Any authenticated user with an active account may register for an eligible Event. Community membership is unnecessary for Event registration.
- Community-specific wall interactions require active membership. Public Community content is accessible without membership.
- Platform administrator and Community permissions are separate.
- Account deletion must preserve user-reference integrity.

Open questions include precise eligible Event states and the retention, anonymization, or deletion policy for each kind of user reference. Request a product decision when work depends on one. Record approved decisions here through the Integration owner.

## F1.5 Community Discover approved Product decisions

### P1 — Community category catalog

APPROVED.

Use a dedicated Community category catalog owned and maintained centrally by VECI.

Initial canonical identifiers and localized labels:

| ID | English | Spanish | German |
|---|---|---|---|
| sports | Sports & Fitness | Deporte y actividad física | Sport & Fitness |
| culture | Culture & Arts | Cultura y arte | Kultur & Kunst |
| social | Social & Lifestyle | Vida social y estilo de vida | Soziales & Lifestyle |
| identity | Nationality & Identity | Nacionalidad e identidad | Nationalität & Identität |
| business | Business & Entrepreneurship | Negocios y emprendimiento | Wirtschaft & Unternehmertum |
| professional | Professional & Technology | Profesiones y tecnología | Beruf & Technologie |
| education | Education & Languages | Educación e idiomas | Bildung & Sprachen |
| support | Support & Wellbeing | Apoyo y bienestar | Unterstützung & Wohlbefinden |
| hobbies | Hobbies & Interests | Pasatiempos e intereses | Hobbys & Interessen |
| other | Other | Otros | Sonstiges |

Rules:

- One primary category per Community.
- Interests remain independent.
- Stable canonical identifiers.
- Localized presentation labels.
- Exact category ID filtering.
- Do not automatically classify legacy records as `other`.
- Unknown or deprecated categories do not exclude otherwise eligible Communities from unfiltered results.
- Unknown or deprecated category labels are omitted from cards.
- Do not reuse retired identifiers for different meanings.

Reconcile these identifiers with existing approved Foundation Contracts before implementation.

Do not silently rename existing identifiers or introduce incompatible duplicate catalogs.

### P2 — Geographic scope

APPROVED.

Support four independent geographic scope kinds:

- local
- regional
- national
- international

Use exact scope-kind filtering.

Do not introduce Community hierarchies.

Reuse the existing canonical geographic reference data.

Identify and document the authoritative source for city, country and subdivision identifiers.

Communities with missing or unreconciled scope remain eligible for unfiltered discovery when all other eligibility requirements are satisfied.

Omit unresolved scope labels.

Defer geographic coverage filtering.

### P3 — City filtering

APPROVED.

- No city restriction by default.
- No automatic location-based preselection.
- Explicit city selection matches the exact canonical anchor city.
- Do not infer geographic coverage from anchor city.
- Clearing the city filter restores unrestricted geographic browsing.

### P4 — Communities in All

APPROVED in VECI-COM-S01, superseding the earlier deferral.

Show a dedicated Communities section within Web All Discovery alongside Events, Businesses and Freelancers. Reuse shared filters and P7 public eligibility. View All selects the Communities tab. The section has independent request and error handling. Mixed ranking remains deferred.

### P5 — Discover filters

APPROVED.

Initial filters:

- Anchor city.
- Community category.
- Geographic scope kind.
- Public-name text search.

Combine different filter dimensions using AND semantics.

Do not apply Event dates or proximity controls to Community discovery.

Defer:

- Interests.
- Geographic coverage.
- Membership policy.
- Suggestions.
- Advanced sorting.

### P6 — Search

APPROVED.

Implement bounded, trimmed, literal prefix matching on the public Community name.

Search must be:

- Case-insensitive.
- Accent-insensitive.
- Consistent across EN, ES and DE clients.

Representative acceptance examples:

- `futbol` matches `Fútbol Latino Köln`.
- `FUTBOL` matches `Fútbol Latino Köln`.
- `musica` matches `Música Latina Berlín`.
- `koln` matches `Köln Latino`.
- `latin` matches `Latin Creatives Berlin`.
- `latino` does not match `Fútbol Latino Köln` under initial prefix semantics.

Define consistent normalization behavior and input limits.

Document German-specific normalization behavior without silently introducing additional transliteration rules.

Defer substring matching, token search, summary search, interests search and suggestions.

### P7 — Public Community card

APPROVED.

Required public identity fields:

- Stable Community ID.
- Canonical slug.
- Public name.
- Canonical anchor city ID.
- Country.

Optional approved Foundation metadata:

- Category.
- Validated geographic scope.
- Public summary.

Reuse existing approved field names and representations.

Use a client-side visual fallback.

Exclude from the initial projection:

- Profile images and other multimedia.
- Contacts.
- Gallery.
- Member counts.
- Interests.
- Membership status.
- Wall content.
- Moderation details.
- Restricted attachments.

Do not introduce dependencies on F1.4 capabilities.

### P8 — Ordering and pagination

APPROVED.

- Descending ObjectId order.
- Cursor-based pagination.
- Stable ordering.
- Current eligibility evaluation on every page.
- Refresh restarts from the first page.
- Prevent duplicate entities within a traversal.

Do not describe this order as publication recency.

Defer popularity, proximity, personalization, relevance ranking and sort controls.

### P9 — User-facing states

APPROVED.

Distinguish:

- Loading.
- No eligible Communities.
- No matching filtered results.
- Request failure.
- Feature unavailable.

Provide Clear filters for filtered empty results.

Provide Retry for request failures.

Hide the Communities entry point when the feature is unavailable.

Omit missing optional metadata labels.

Support EN, ES and DE.

Final localized copy may be prepared by the responsible client implementation agents.

### P10 — Lifecycle and Publication eligibility

APPROVED.

Reuse the accepted F1.3 operational predicate and existing Publication eligibility.

Require Communities to be published, approved and operational.

Exclude:

- Ownerless Communities.
- Closed Communities.
- Blocked Communities.
- Suspended Communities.
- Unapproved Communities.
- Unpublished Communities.

Keep otherwise eligible Communities visible during voluntary closure review until closure becomes effective.

Evaluate legacy records using the accepted operational predicate.

Do not infer ownership or introduce new lifecycle semantics.

Event eligibility remains outside this assignment.

### Deferred enhancements

The following enhancements are not part of PH1-CTR-05:

- Geographic coverage matching.
- Advanced search and suggestions.
- Profile multimedia.
- Community member counts in Discover.
- Upcoming Event previews.
- Advanced ranking.
- Personalization.
- Internal Community content discovery.

Register these as deferred enhancements without activating implementation assignments.
