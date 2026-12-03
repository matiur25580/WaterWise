# Milestone 9 — Water-loss Corrective Action Governance

## Purpose
Turn a saved, meter-derived non-revenue-water (NRW) snapshot into a controlled investigation and remediation register. A corrective action is linked to a same-tenant water-balance report; it does not claim that the report has identified a physical leak.

## Action record
Each action records a utility-scoped action number, source report, title, description, category, priority, due date, creator and optional active utility-member assignee. Categories include leak repair, meter accuracy, unauthorized consumption, pressure management, data quality and other.

## Lifecycle
- `open → in_progress → ready_for_verification → verified`
- Open, in-progress and ready-for-verification actions may be cancelled.
- A resolution summary (10–2,000 characters) is mandatory before submitting for verification.
- An independent verifier must record one of `effective`, `ineffective` or `insufficient_evidence`, with a note.
- The creator and assigned action owner cannot verify their own action.
- Status transitions and verification create append-only actor-attributed events.

## API
All routes are under `/api/v1/organizations/:organizationId` and inherit authentication, active membership and server-derived tenant context.

| Method | Route | Permission | Purpose |
|---|---|---|---|
| GET | `/water-loss/actions` | `water_loss:read` | Paginated action register |
| GET | `/water-loss/actions/summary` | `water_loss:read` | Active, overdue, due-soon and verified counts |
| GET | `/water-loss/actions/:actionId/events` | `water_loss:read` | Append-only event history |
| POST | `/water-loss/actions` | `water_loss:manage` | Create action linked to same-tenant report |
| PATCH | `/water-loss/actions/:actionId/status` | `water_loss:manage` | Controlled lifecycle transition |
| POST | `/water-loss/actions/:actionId/verify` | `water_loss:manage` | Independent verification |

Due-soon is defined as due within the next 30 days. Overdue counts include open, in-progress and awaiting-verification actions whose due date is earlier than server time.

## Boundaries
This milestone does not add automated reminders, external communications, automatic technician dispatch, telemetry ingestion, physical leakage attribution, regulatory certification, billing changes or a claim of measured water savings.


## Delivery validation
- Status: complete and merged to `main` via [PR #11](https://github.com/matiur25580/WaterWise/pull/11)
- Exact-head CI: [run #46933746823](https://github.com/matiur25580/WaterWise/actions/runs/46933746823) — passed
- Post-merge main CI: [run #46933852131](https://github.com/matiur25580/WaterWise/actions/runs/46933852131) — passed
- Merge commit: `976ed1bce7791599fdb5c095acc1e62865b35936`
