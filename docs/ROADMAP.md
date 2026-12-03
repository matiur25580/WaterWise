# WaterWise delivery roadmap

| Milestone | Scope | Status |
|---|---|---|
| M1 | MERN TypeScript foundation, security and local runtime | Complete |
| M2 | Authentication, utility tenancy and RBAC | Complete |
| M3 | Asset and service-zone registry | Complete |
| M4 | Maintenance work orders and field assignment | Complete |
| M5 | Water quality sampling and results | Complete |
| M6 | Cumulative meter readings and consumption summaries | Complete |
| M7 | Leak incident intake, triage, technician response and linked repair work orders | Implemented; CI/review pending |
| M8 | Meter-based water balance, NRW snapshots and operational loss intelligence | Complete |
| M9 | Water-loss corrective action register, deadline governance and independent verification | Complete (PR #11 merged; exact-head and post-merge CI passed) |\n| M10 | Water-quality excursion investigation, containment and independent disposition | Implemented; CI/review pending |

## M7 acceptance criteria
- [x] Tenant-scoped incident intake with asset/zone validation
- [x] Incident type, source, severity and controlled lifecycle
- [x] Active same-tenant field-technician assignment
- [x] Create and link a maintenance work order with inherited assignee
- [x] Append-only actor-attributed incident event history
- [x] Separate estimated and verified loss, with resolution evidence
- [x] Response metrics by period, service zone and severity
- [x] Responsive incident command workspace

## M8 acceptance criteria
- [x] Manager-selected system-input and authorized-consumption meter groups
- [x] Server-derived totals from recorded interval consumption
- [x] Deterministic NRW volume and percentage calculation
- [x] Reject invalid meter sets, missing coverage and impossible balances
- [x] Persist source meter provenance and actor-attributed immutable snapshots
- [x] Aggregated water-loss summary and responsive reporting workspace
- [x] Unit/schema tests for water balance calculation and provenance
- [x] Database-backed tenant-isolation and route integration tests for leak incidents, meter reports and water-loss summary

## Boundaries
No fabricated telemetry, predictive leak claims, automatic dispatch, billing execution, regulatory certification, customer-level allocation or live SCADA/AMI/IoT integration.


## M9 acceptance criteria
- [x] Create tenant-scoped corrective actions linked to a saved water-balance report
- [x] Capture category, priority, due date, action owner and bounded description
- [x] Enforce active same-utility membership for an optional assignee
- [x] Enforce controlled open → in-progress → ready-for-verification lifecycle
- [x] Require a documented resolution summary before independent verification
- [x] Prevent the creator and assigned action owner from verifying their own action
- [x] Record verification outcome, reviewer, timestamp and note
- [x] Append actor-attributed lifecycle and verification events
- [x] Provide paginated register and tenant-scoped overdue/due-soon/verification summaries
- [x] Add React action register, manager workflow and database-backed tenant/isolation tests
- [x] Complete exact-head CI and review (PR #11 exact-head run #46933746823 passed)

## M9 boundaries
No automatic dispatch, reminders, email/SMS/push, telemetry ingestion, proof of physical leakage reduction, regulatory certification or automated billing adjustments.


## M9 validation record
- Implementation PR: https://github.com/matiur25580/WaterWise/pull/11
- Exact-head validation: https://github.com/matiur25580/WaterWise/actions/runs/46933746823 (passed)
- Post-merge main validation: https://github.com/matiur25580/WaterWise/actions/runs/46933852131 (passed)
- Merge commit: `976ed1bce7791599fdb5c095acc1e62865b35936`

 
## M10 acceptance criteria
- [x] Open tenant-scoped excursion cases only from same-utility samples assessed as attention or outside-reference
- [x] Capture case number, severity, investigation summary and containment/follow-up action
- [x] Accept only safe evidence pointers (vault://, s3://, gs://); no binary upload or file serving
- [x] Enforce organization-unique case numbers and bounded paginated register
- [x] Require independent reviewer attribution and reasoned resolve/rework decisions
- [x] Prevent case creators from reviewing their own cases
- [x] Support creator-only resubmission with a bounded 20-attempt limit
- [x] Append actor-attributed lifecycle events and provide event history
- [x] Add React investigation workspace, schema tests and milestone documentation
- [ ] Complete exact-head CI and review

## M12 acceptance criteria
- [x] Add tenant-scoped follow-up sampling status aggregation
- [x] Report submitted, accepted, rework-required and stale submitted records
- [x] Surface follow-up verification workload in the excursion workspace
- [x] Add deterministic summary tests and milestone documentation
- [ ] Complete exact-head CI and review

## M10 boundaries
This is an internal utility investigation workflow. It does not determine public-health safety, replace laboratory judgement, issue regulatory notifications, certify drinking water, trigger automatic customer advisories or control treatment/distribution equipment.


## M13 acceptance criteria
- [x] Create tenant-scoped, versioned standards for each quality parameter and sample source type
- [x] Enforce one active standard per parameter/source type and retire versions without rewriting historical standards
- [x] Assess recorded measurements deterministically against the effective standard version at test time
- [x] Snapshot sample identity, collection/test times, asset, service zone, measured values, units, threshold bounds and standard version on each case
- [x] Derive exception classification and severity on the server; never trust client-supplied severity
- [x] Capture root-cause category, active same-utility accountable owner, due date and safe evidence pointers
- [x] Enforce tenant-scoped standard/case APIs and active membership checks
- [x] Require independent verification by someone other than the case creator and accountable owner
- [x] Record explicit effective, ineffective or more-evidence-required outcomes and append actor-attributed events
- [x] Add deterministic assessment and schema tests plus standards and investigation workspace UI
- [x] Add database-backed route integration coverage for tenant isolation, standard retirement/history, case creation and independent verification
- [ ] Complete exact-head CI and review

## M13 boundaries
Standards are utility-managed operational thresholds, not regulatory or medical advice. No sensor/SCADA integration, laboratory certification, public-health determination, regulatory filing, automated customer alert, or automatic declaration that water is safe.
