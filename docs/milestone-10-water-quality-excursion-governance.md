# Milestone 10 — Water-quality excursion investigation & disposition

## Purpose
Convert a flagged sample into an accountable internal investigation and containment workflow. Only samples assessed as `attention` or `outside_reference` can be escalated.

## Workflow
1. A utility member with quality-management permission opens a case against a same-tenant sample.
2. The case records severity, investigation summary, containment/follow-up action and optional safe evidence references.
3. A different authorized member reviews the case and records a reasoned resolution or requests rework.
4. The original creator may revise and resubmit a rework-required case.
5. Every lifecycle action is recorded in append-only actor-attributed history.

## Controls
- Tenant identity is derived from authenticated active membership and permission middleware.
- Sample lookup is scoped to the active utility.
- Case numbers are unique within a utility.
- Creator cannot review their own case.
- Conditional state updates prevent stale review/resubmission decisions.
- Resubmission is capped at 20 attempts.
- Evidence is metadata-only: `vault://`, `s3://` and `gs://` references; no upload or file serving.
- Lists are paginated and bounded to 100 records.

## API
All routes are under `/api/v1/organizations/:organizationId`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/water-quality/excursions` | Bounded case register with status/severity filters |
| POST | `/water-quality/excursions` | Open case from an attention/outside-reference sample |
| POST | `/water-quality/excursions/:id/decision` | Independent resolve or request-rework decision |
| POST | `/water-quality/excursions/:id/resubmit` | Creator-only rework resubmission |
| GET | `/water-quality/excursions/:id/events` | Append-only lifecycle history |

## Boundaries
The workflow does not determine public-health safety, replace laboratory judgement, issue regulatory notifications, certify drinking water, trigger customer advisories or control treatment/distribution equipment.
