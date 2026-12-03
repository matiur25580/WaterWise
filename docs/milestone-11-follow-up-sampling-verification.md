# Milestone 11 — Follow-up sampling verification

This milestone adds a separate evidence and review stage for quality excursions returned for rework.

## Workflow

1. A quality excursion enters `rework_required` through the existing M10 workflow.
2. A different operator submits a completed, within-reference sample from the same tenant and source asset.
3. The submitter records an observation window, concise explanation, and safe evidence references.
4. A reviewer who is neither the submitter nor the original excursion creator accepts or requests further rework.
5. Acceptance transitions the excursion to `resolved` and appends a resolution event using a conditional state update.

## API

- `GET /api/v1/organizations/:organizationId/water-quality/excursions/:excursionId/follow-ups`
- `POST /api/v1/organizations/:organizationId/water-quality/excursions/:excursionId/follow-ups`
- `POST /api/v1/organizations/:organizationId/water-quality/excursions/:excursionId/follow-ups/:followUpId/review`

## Controls and limits

- Tenant context comes from organization-access middleware; sample and excursion lookups are tenant-scoped.
- Follow-up requires a rework-required excursion and a results-recorded sample assessed within reference from the same asset.
- Sample test time must fall inside the declared observation window.
- Safe evidence references are pointers only; this feature does not implement file uploads or certify water safety.
- Sample reuse is prevented by a unique tenant-scoped index. Decisions use conditional updates to reject stale concurrent review.
- This workflow records operational evidence and does not claim regulatory certification or laboratory accreditation.
