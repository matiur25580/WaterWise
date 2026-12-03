# WaterWise

**Smart Water Utility & Infrastructure Operations Platform**

WaterWise provides a secure workspace foundation for municipal water utilities, water districts and infrastructure operators coordinating water assets, service zones, consumption, quality checks, leakage response and field maintenance.

## Milestone 1 — Enterprise foundation

- React + TypeScript + Vite web application and responsive utility-operations shell
- Express + TypeScript API, MongoDB/Mongoose configuration and Zod environment validation
- Helmet, explicit CORS, bounded JSON parsing, health endpoint and centralized errors
- Dockerfiles, Docker Compose and GitHub Actions CI

## Milestone 2 — Identity & utility tenant access

- Individual user accounts with normalized unique email and bcrypt password hashing
- Short-lived issuer/audience-bound JWT access tokens
- Opaque refresh tokens stored as SHA-256 digests, HttpOnly cookie delivery, rotation, logout, logout-all and refresh-reuse family revocation
- Organization and membership models with database-enforced uniqueness and supporting indexes
- Utility roles: owner, utility administrator, operations manager, field technician, water-quality officer, customer-service agent, auditor and read-only analyst
- Server-derived membership checks and centralized permission middleware; client-provided organization IDs or roles are never authorization context
- Organization creation, membership listing and controlled addition/removal of existing accounts
- Last-active-owner safeguards, auth rate limiting, trusted-Origin checks for cookie refresh/logout, and protected profile endpoints
- React sign-in/registration, session bootstrap, utility workspace chooser and role-aware membership display

## Local development

Requirements: Node.js 20.18+ and MongoDB 7+.

```bash
cp .env.example .env
# Set JWT_SECRET to a random secret of at least 32 characters.
npm install
npm run dev
```

Web: http://localhost:5173  
API: http://localhost:4000/api/v1  
Health: http://localhost:4000/api/v1/health

## Validation

```bash
npm run typecheck
npm test
npm run build
```

## Security configuration

Set a unique high-entropy `JWT_SECRET` in every environment. Production startup rejects the development placeholder. Set `COOKIE_SECURE=true` behind HTTPS and configure `CLIENT_ORIGIN` to the exact trusted frontend origin. Never commit real secrets or use local demo credentials in a shared environment.

## Scope boundaries

This milestone does not include email invitation delivery, SSO, MFA, owner transfer, utility asset records, service-zone assignments, live SCADA/IoT ingestion, billing execution, water-quality certification or predictive leak detection. Member addition is limited to already registered active accounts. Domain data and field-zone scoping arrive in later milestones. No live customer or operational data is included.

## Milestone 3 — Infrastructure & service-zone registry

- Tenant-scoped service zones with organization-unique codes and active/inactive state.
- Utility asset registry for pumps, pipes, valves, reservoirs, treatment plants, meters, sensors, hydrants and other infrastructure.
- Asset records include human-readable tags, category, manufacturer/model/serial metadata, installation date, criticality, operational status, owning team, optional service-zone assignment and validated GeoJSON point coordinates.
- Paginated asset search/filter APIs and tenant-safe asset detail/update endpoints.
- Role permissions: owners, utility administrators and operations managers manage registry records; field technicians, water-quality officers, auditors and read-only analysts have read access; customer-service agents can read service zones only.
- Cross-tenant zone assignment is rejected. Asset tags and zone codes are unique within each utility.
- Responsive workspace for creating service zones, registering assets and filtering inventory.

See [Milestone 3 infrastructure registry documentation](docs/milestone-3-infrastructure-registry.md). This milestone does not include live sensor ingestion, SCADA integration, work orders, water-quality sampling or predictive leak detection.

## Milestone 4 — Field maintenance & work orders

- Create asset-linked corrective, preventive, inspection and emergency work orders.
- Capture priority, due/scheduled timestamps, requester, assignee and completion summary.
- Assign work only to active field-technician memberships in the same utility.
- Enforce explicit lifecycle transitions: open → assigned → in progress → on hold / completed, with permitted cancellation paths.
- Require a completion summary before completion.
- Maintain append-only work-order event records for creation, assignment, status changes, comments and completion.
- Field technicians can list, view and update only work orders assigned to their active membership; utility managers retain operational oversight.
- Add a responsive work-order workspace with creation, assignment, status actions and history.

See [Milestone 4 maintenance work orders documentation](docs/milestone-4-maintenance-work-orders.md). This milestone does not include predictive maintenance, external dispatch integrations, parts procurement, contractor portals, mobile offline sync or sensor-triggered work-order creation.


## Milestone 5 — Water quality sampling & results

- Tenant-scoped sample register linked to utility-owned source assets, with collection point, source type, sample timestamp, collector and optional laboratory metadata.
- One-time result submission for pH, turbidity, free chlorine and E. coli; immutable submitted result sets.
- Deterministic within-reference / attention / outside-reference screening outcomes using documented starter bands; these are operational indicators, not regulatory certification.
- Role permissions for water-quality officers and utility managers, paginated filters, responsive sampling/result workspace and documentation.

See [Milestone 5 water quality sampling documentation](docs/milestone-5-water-quality-sampling.md).

## Milestone 6 — Meter reading & consumption intelligence

- Append-only cumulative meter readings linked to active tenant-owned meter assets.
- Monotonic timestamp/register validation, unique meter/time records and server-calculated interval consumption in m³.
- Paginated reading history and per-meter/utility consumption summaries for optional date windows.
- Field technician reading capture, utility-manager controls, role-based read access and responsive workspace.

See [Milestone 6 meter reading intelligence documentation](docs/milestone-6-meter-reading-intelligence.md).

Neither milestone claims live laboratory, AMI/IoT/SCADA integrations, billing, leak prediction, public-health alerts or regulatory certification. Manual data entry and operational review remain required.


## Milestone 7 — Leak incident management & response

- Tenant-scoped incident intake linked to active utility assets and registered service zones.
- Severity/type/source classification, triage lifecycle, field-technician assignment and append-only actor-attributed event history.
- Manager-created maintenance work orders linked to leak incidents; assigned technician is carried into the work order.
- Resolution summaries, estimated versus verified water loss, false-alarm reasons and response-time intelligence by zone/severity.
- Field technicians can progress only incidents assigned to their active utility membership.

See [Milestones 7–8 documentation](docs/milestones/milestone-7-8-leak-response-water-loss.md).

## Milestone 8 — Water loss & Non-Revenue Water intelligence

- Utility managers select distinct system-input and authorized-consumption meter groups.
- The API derives volumes from stored interval meter-reading deltas; clients cannot submit fabricated volume totals.
- Calculate and persist NRW volume and percentage with period, source meter provenance, reading counts and actor attribution.
- Validate meter tenancy/category/status, meter coverage, reporting windows, input/consumption consistency and unique report periods.
- Dashboard summarizes saved water-balance reports and verified incident-loss records.

NRW remains a coverage-dependent operational estimate. The platform does not claim regulatory water-audit compliance, customer billing, hydraulic modelling, live SCADA/IoT ingestion or predictive leak detection.


## Milestone 9 — Water-loss corrective action governance
The water-loss workspace now supports a tenant-scoped corrective action register linked to saved NRW snapshots. Actions have categories, priorities, due dates and optional utility-member ownership. Managers track investigation through a documented resolution and independent verification. The creator and assigned owner cannot verify their own action; verification outcome, reviewer and append-only event history are retained. Overdue, due-soon and verification queues are summarized from server-side records.

 
## Milestone 10 — Water-quality excursion investigation & disposition
Flagged water-quality samples (attention or outside-reference) can be escalated into tenant-scoped investigation cases with severity, containment/follow-up actions and safe evidence references. Independent reviewers can resolve a case or request rework; only the original creator can resubmit. Actor-attributed lifecycle history is retained. This is internal operational governance, not public-health determination, regulatory notification or drinking-water certification.

---

## Milestone 12 — Follow-up sampling quality oversight

**Implemented on `main`** and documented in [`docs/milestone-12-portfolio-oversight.md`](docs/milestone-12-portfolio-oversight.md).

- **Portfolio endpoint:** `GET /api/v1/organizations/:organizationId/water-quality/follow-ups/oversight`
- **Oversight:** Reports submitted, accepted and rework-required follow-ups, records submitted for more than seven days, and the oldest pending submission timestamp. It uses the existing quality-read permission and server-derived organization context.
- **Workspace:** The water-quality excursion workspace shows follow-up volume, independent-review backlog and aging submissions.
- **Governance boundary:** These are workflow and evidence-aging measures, not a water-safety determination, regulatory certification, automatic escalation or laboratory accreditation.

The overview is derived from persisted, tenant- or matter-scoped workflow records; it is an operational visibility feature, not an autonomous decision engine.

## Product brief and intended users
WaterWise supports municipal water utilities, water districts, infrastructure operators, field supervisors, water-quality officers, maintenance planners and operational analysts. It connects asset/service-zone records with maintenance, quality sampling, meter readings, leak response and water-loss reporting.

## Enterprise capability map
- Infrastructure and service-zone registry with tenant-bound references.
- Field maintenance and guarded work-order lifecycle.
- Water-quality sample/result records with explicit screening boundaries.
- Append-only meter readings and server-derived consumption deltas.
- Leak incident response and coverage-dependent NRW intelligence.

## Architecture and verification
React/TypeScript/Vite, Express/TypeScript and MongoDB/Mongoose, with Zod configuration validation, role-scoped APIs and Docker-based local services. Run `npm run typecheck`, `npm test` and `npm run build`; check CI independently. Preserve source readings and provenance for derived metrics.

## Security, safety and data quality
Tenant scope comes from authenticated membership, not client input. Restrict operational data by role, record state transitions, protect credentials and use TLS, managed secrets, backup/restore, monitoring and independent review before production. Meter-derived water balances depend on coverage and input quality; screening flags are not regulatory certification, public-health advice or a substitute for qualified review.

## Dashboard showcase — 12 illustrative screens

The following screens are **illustrative interface concepts** with fictional water-utility records and metrics. They are not live SCADA/IoT telemetry, real operational records or screenshots from a deployed utility system. Each panel is shown full-width in a single-column sequence.

### 01 · Utility operations overview

![WaterWise illustrative dashboard 01: Utility operations overview](docs/assets/dashboard/01-utility-operations-overview.svg)

Service coverage, active incidents and asset condition.

### 02 · Infrastructure asset registry

![WaterWise illustrative dashboard 02: Infrastructure asset registry](docs/assets/dashboard/02-infrastructure-asset-registry.svg)

Tenant-owned pumps, pipes, valves, meters and treatment assets.

### 03 · Service-zone operations

![WaterWise illustrative dashboard 03: Service-zone operations](docs/assets/dashboard/03-service-zone-operations.svg)

Service-area status, ownership and zone-level context.

### 04 · Preventive maintenance board

![WaterWise illustrative dashboard 04: Preventive maintenance board](docs/assets/dashboard/04-preventive-maintenance-board.svg)

Maintenance priorities, due work and technician accountability.

### 05 · Water-quality sampling

![WaterWise illustrative dashboard 05: Water-quality sampling](docs/assets/dashboard/05-water-quality-sampling.svg)

Sampling activity, submitted measurements and screening outcomes.

### 06 · Meter reading intelligence

![WaterWise illustrative dashboard 06: Meter reading intelligence](docs/assets/dashboard/06-meter-reading-intelligence.svg)

Meter reading coverage, interval consumption and data quality.

### 07 · Leak incident response

![WaterWise illustrative dashboard 07: Leak incident response](docs/assets/dashboard/07-leak-incident-response.svg)

Leak triage, severity, response ownership and resolution.

### 08 · Field work-order workspace

![WaterWise illustrative dashboard 08: Field work-order workspace](docs/assets/dashboard/08-field-work-order-workspace.svg)

Assigned field work, completion notes and work-order history.

### 09 · Water-loss and NRW analysis

![WaterWise illustrative dashboard 09: Water-loss and NRW analysis](docs/assets/dashboard/09-water-loss-and-nrw-analysis.svg)

System input versus authorized consumption with coverage context.

### 10 · Water-balance report detail

![WaterWise illustrative dashboard 10: Water-balance report detail](docs/assets/dashboard/10-water-balance-report-detail.svg)

Saved reporting periods, source meter provenance and review status.

### 11 · Operational performance trends

![WaterWise illustrative dashboard 11: Operational performance trends](docs/assets/dashboard/11-operational-performance-trends.svg)

Response patterns, asset availability and utility service indicators.

### 12 · M12 follow-up sampling oversight

![WaterWise illustrative dashboard 12: M12 follow-up sampling oversight](docs/assets/dashboard/12-follow-up-sampling-oversight.svg)

Independent-review backlog, rework follow-ups and oldest pending submission.


## Roadmap and readiness
The existing milestone sections describe implemented workflows. Candidate future increments include secured SCADA/AMI adapters, data-quality anomaly review, offline field capture, alert delivery, observability and independent utility/security validation. They are not represented as delivered. WaterWise is not a hydraulic model, billing platform or regulatory compliance certificate.
