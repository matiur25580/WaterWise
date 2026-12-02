# Milestone 6 — Meter Reading & Consumption Intelligence

## Scope
Capture cumulative meter-register readings and calculate the interval delta between successive reads. All records are tenant-scoped and append-only through the API.

## Data integrity
- A reading references an active, non-retired asset categorized as a meter.
- Reading value is a finite non-negative cumulative volume in cubic metres (m³).
- The timestamp and cumulative value must both advance beyond the most recent reading for that meter; duplicate meter/timestamp pairs are rejected by a unique index.
- Each record captures the authenticated actor, timestamp, current register value, previous register value and calculated consumption delta.
- The first reading is a baseline and has no calculated interval consumption. No edit/delete endpoint is exposed.

## API
- `GET /api/v1/organizations/:organizationId/meter-readings` — paginated tenant-scoped history with meter and date filters.
- `POST .../meter-readings` — record a cumulative read, validating meter ownership/category and monotonic progression.
- `GET .../meter-readings/summary` — group recorded interval deltas by meter for an optional date window.

Owners, utility administrators and operations managers can manage readings; field technicians can submit readings; permitted utility roles receive read access. Authorization always resolves the active membership on the server.

## Interpretation and boundaries
The summary is the sum of captured interval deltas, not a demand forecast or billing statement. Reads are manual; no AMI/IoT/SCADA integration, tariff calculation, invoice generation, leak prediction, customer account model or automated anomaly alert is implemented. Backdated/corrected reads need a separately governed correction workflow.
