# F1.4 final acceptance and F1.5 transition

**Standard validation passed. Independent security reacceptance remains pending.** Final F1.4 text acceptance and F1.5 implementation remain gated. The exact candidate is `fecfdee497f71fc4a92290bae8faa000c8782d22`; the correction is `dd196edd265aacbdfb8ccaab198d5ef1b124b059`. The previous blocked revision was `95acc587e4e4da870b12211ac3b26d4a0f36f208`. There is no newly accepted F1.5 implementation base.

## Acceptance record

| Gate | State and evidence |
| --- | --- |
| A · Independent authorization replay | PENDING. Previous finding and correction evidence reviewed. No dedicated Daybreak replay on the final candidate. |
| B · Authorization consistency | Scoped diff reviewed. A local manager role check is shared by create/edit and evaluated before mutation. The opt-in edit remains author-scoped. The correction does not change policy defaults, private projections, or the moderation path. Formal security gate pending. |
| C · Cross-process consistency | Candidate regression covers demotion via a second Backend before the Community write. The regression passed in the full isolated rerun. Separate independent security acceptance remains pending. |
| D · Standard regression | Backend build, standalone TypeScript, 191/191 Backend tests, 152/152 Contracts tests, exact installed 0.7.0 parser, clean official preflight and diff check passed. [Backend suite](C:/Users/acami/AppData/Local/Temp/veci-f14-final-fecfdee/backend.json) · [Contracts suite](C:/Users/acami/AppData/Local/Temp/veci-f14-final-fecfdee/contracts.json) Exact package `@ndrs92/contracts@0.10.0` from `fe900e114d1f0e279bf44fa5f98b813596833a77`, SHA-256 `09D0C2E924EC790E33E2DC949320CE504AF241CCA209A237495876FB49889F66`. Shared 0.7.0 pins and root lockfile remain intact. |
| E · Media containment | Existing restriction retained. The correction keeps `requireSafePostImages` in the write paths and changes no projection or media-delivery code. Historical exposure and provider-side revocation remain unverified. |

D-017 and D-020 retain internal defaults for new and existing records. D-018 and D-023 keep configurable public publishing permission and the active-member default. D-019 combines scoped runtime queries with the media restriction and remains subject to independent security acceptance. D-021 keeps author withdrawal and manager tightening without adding authority over other authors' content. D-022 and D-024 retain direct publishing defaults and the eligible local-manager review exemption. D-025 and D-026 keep revision-bound approval and preserve existing policy decisions across configuration changes. This is a focused diff and regression review.

[Security acceptance record](F1_4_DAYBREAK_SECURITY_ACCEPTANCE.md) · [Prior independent acceptance](F1_4_INDEPENDENT_ACCEPTANCE_AND_MEDIA_HANDOFF.md) · [Product rules](PRODUCT_RULES.md)

## F1.5 technical dependency analysis

| Area | Existing architecture and proposed dependency |
| --- | --- |
| Response composition | Legacy mixed Discover serves Event, Business and Freelancer. The existing dedicated Community directory is a separate city/interest query. Add a versioned Community-only response first. A Community discriminator in mixed Discover requires a separately approved opt-in union and ordering behavior. Preserve legacy `all`, categories, suggestions, source filters and result shapes. |
| Public card | Reuse Foundation's approved public geography, category and summary primitives and the canonical Publication slug. Agree on a strict card allowlist with public identity and profile metadata only. Omit unclassified or suppressed metadata according to Foundation rules. Exclude wall posts, post counts, comments, manager metadata and restricted post attachments. |
| Eligibility | Query published Community Publication and approved, active, owned and operational Community together. Filter before search-derived metadata, counts, sort and limit. Preserve canonical IDs and slugs and withdraw inactive results without a stale shared cache serving them. |
| Geography and category | Distinguish the canonical city/country anchor from geographic coverage. Keep existing city and category filters scoped to their legacy callers. Use canonical reviewed Community category and scope values in the opt-in shape after Product sets matching and fallback rules. Event distance and date filters retain their current meaning. |
| Search and seek | Bound input. The design proposes name-prefix search first. Confirm fields, normalization and ordering before coding. Version any opaque cursor and bind it to normalized filters and deterministic sort plus unique tie-breaker. Deduplicate using entity identity and verify stable pages, invalid cursors, filter mismatch and visibility withdrawal. |
| Indexes | Compare an indexed Publication-to-Community join or a bounded Community-first query. Reuse unique Publication entity lookup, review the status/type and approved/active seek predicates, and use fixture explains to justify category, anchor, interest and search indexes. Avoid a compound index over multiple array fields. Schedule any production index changes separately. |
| Clients | Web and Mobile need version-aware parsing, filter labels, stable card IDs, cursor and fallback fixtures. Reuse the deferred PH1-CTR-05-LIST request for a public list projection. Client adoption and mixed results follow their own approvals. |

**Contracts dependency:** A separate `PH1-CTR-05` candidate is required for the versioned strict query, public Community card/list response, opaque cursor contract and validation/error behavior. Keep the 0.10.0 exports and historical strict parsers compatible. Scope a mixed-result Community variant separately. Require independent artifact approval before assigning Backend implementation.

**Product decisions open:** Canonical Community taxonomy and handling of unclassified categories, geographic anchor and coverage matching, search fields and normalization, deterministic ordering and any future cross-type ranking or recommendations, and the timing of mixed Discover opt-in. The Phase 1 design supplies proposals, and these remain dependencies. Global post discovery is outside scope.

**Media dependency:** Keep the proposed F1.4-MEDIA investigation separate from metadata-only Discover. An isolated provider environment is required before write tests or architecture selection. Continue rejecting new post attachments and withholding stored URLs. Historical exposure and provider-side revocation remain unverified. Formal media activation remains subject to the F1.4 text acceptance decision.

**Next authorized action:** Obtain access to the authorized isolated security workflow and record the pending F1.4 security result against the exact candidate. Integration can prepare the Product and PH1-CTR-05 decisions above in parallel. Do not start F1.5 implementation or activate client rollout. Production remains blocked.

## Subsequent development decision

The [continuous development and release governance](CONTINUOUS_DEVELOPMENT_AND_RELEASE_GOVERNANCE.md) authorizes isolated F1.5 metadata-only technical design from accepted F1.3. Backend implementation remains gated on its direct Product, Contracts, assignment and fixture prerequisites. This decision preserves the F1.4 acceptance and production restrictions recorded above.
