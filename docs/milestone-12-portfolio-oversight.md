# M12 — Follow-up sampling quality oversight

## Purpose
Help water-quality managers monitor the follow-up sampling verification queue after an excursion is returned for rework.

## API
- `GET /api/v1/organizations/:organizationId/water-quality/follow-ups/oversight`
- Uses the existing `quality:read` permission and server-derived organization context.
- Reports submitted, accepted and rework-required follow-ups, records submitted for more than seven days, and the oldest pending submission timestamp.

## Workspace
The excursion workspace shows follow-up volume, independent-review backlog and aging submissions.

## Boundaries
These are workflow and evidence-aging measures, not a water-safety determination, regulatory certification, automatic escalation or laboratory accreditation.
