# WaterWise delivery roadmap

| Milestone | Scope | Status |
|---|---|---|
| M1 | MERN TypeScript foundation, security and local runtime | Complete |
| M2 | Authentication, utility tenancy and RBAC | Complete |
| M3 | Asset and service-zone registry | Complete |
| M4 | Maintenance work orders and field assignment | Complete |
| M5 | Water quality sampling and results | Complete |
| M6 | Cumulative meter readings and consumption summaries | Complete |
| M7 | Leak incident intake, triage, technician response and linked repair work orders | Complete |
| M8 | Meter-based water balance, NRW snapshots and operational loss intelligence | Complete |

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
- [x] Tenant-scoped planned and emergency interruption records linked to active service zones
- [x] Reject duplicate zones, foreign-tenant zones and overlapping planned interruption windows
- [x] Validate planned → active → restored and planned → cancelled lifecycle transitions
- [x] Record actual activation/restoration timestamps and reasoned cancellation
- [x] Append-only actor-attributed lifecycle events and tenant-scoped history
- [x] Responsive service interruption planning and status workspace
- [x] MongoDB-backed lifecycle, overlap and tenant-isolation integration tests

## M9 boundaries
No customer notification delivery, valve control, SCADA/AMI/IoT ingestion, hydraulic modelling or automatic restoration confirmation.
