# Milestones 7–8 — Leak Response & Water Loss Intelligence

## Milestone 7: Leak incident management and response

- Tenant-scoped incident register linked to an active utility asset and its service zone.
- Capture incident number, source, type, severity, report time, description and optional estimated water loss.
- Enforce a controlled lifecycle: reported → triaged → assigned → investigating → repair_required / mitigated → closed; false-alarm classification is explicit and requires a reason.
- Assignment is restricted to active field-technician memberships in the same utility.
- Managers can create an asset-linked maintenance work order from an incident; the work order is assigned to the same technician when one has been selected.
- Technician actions are limited to incidents assigned to their active membership; tenant-scoped incident history is append-only and actor-attributed.
- Resolution/mitigation requires a summary; verified loss is recorded separately from initial estimates.
- Response intelligence reports incident volumes, open/confirmed/false-alarm counts, triage and mitigation durations, and incident estimates grouped by service zone and severity.

## Milestone 8: Meter-based water balance and NRW

- Managers select distinct active meter sets for system input and authorized consumption.
- Volumes are calculated server-side from stored interval consumption deltas whose reading timestamps fall within the selected period. No user-entered totals are accepted.
- Formula: NRW (m³) = system input − authorized consumption; NRW (%) = NRW ÷ system input × 100.
- Reject duplicate meter assignments, cross-tenant/non-meter/retired assets, missing reading coverage, zero system input, consumption greater than input, invalid periods and duplicate report periods.
- Persist a tenant-scoped, actor-attributed snapshot with source meter IDs, period, totals, percentage and source reading counts. No edit/delete endpoint is exposed.
- Summary combines saved water-balance snapshots with reported leak incident counts and verified incident loss.

## API

All routes are under /api/v1/organizations/:organizationId and use authenticated, active organization membership with server-derived permissions.

| Method | Route | Purpose |
|---|---|---|
| GET/POST | /leak-incidents | List/report incidents |
| POST | /leak-incidents/:incidentId/assign | Assign active field technician |
| POST | /leak-incidents/:incidentId/work-order | Create linked maintenance work order |
| PATCH | /leak-incidents/:incidentId/status | Progress incident lifecycle |
| GET | /leak-incidents/:incidentId/events | Read append-only incident history |
| GET | /leak-intelligence/summary | Response metrics by period, zone and severity |
| GET/POST | /water-balance/reports | List/create meter-based water balance snapshots |
| GET | /water-loss/summary | Aggregate saved NRW reports and incident loss |

## Interpretation and boundaries

NRW is an operational water-balance estimate based on the chosen meter coverage, not proof that all measured losses are physical leakage. It is not a regulatory water audit, billing statement, or customer-level loss allocation. Interval deltas are assigned by reading timestamp; they are not prorated across period boundaries. No live SCADA/AMI/IoT feed, hydraulic model, predictive leak detection, automated dispatch or regulatory certification is claimed.
