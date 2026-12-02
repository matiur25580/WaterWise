# Milestone 5 — Water Quality Sampling & Results

## Scope
Register utility-owned water samples, capture laboratory measurements once, and provide a deterministic operational screening outcome. This is a workflow aid, not a regulatory compliance engine or drinking-water safety certification.

## Records and workflow
- A sample has a utility-unique sample number, tenant-owned source asset, collection point, source type (raw, treated or distribution), sample timestamp, collector and optional laboratory.
- Water-quality officers, utility administrators, operations managers and owners can create samples and record results.
- A sample moves from `collected` to `results_recorded`. Results are immutable after submission; corrections require a separately documented future workflow rather than silent edits.
- Captured measures: pH, turbidity (NTU), free chlorine (mg/L) and E. coli (CFU/100mL). At least one measure is required; each value is range-validated.

## Screening logic
The API labels submitted measurements `within_reference`, `attention` or `outside_reference` using documented starter bands: pH 6.5–8.5, turbidity at most 5 NTU for raw water and 1 NTU for treated/distribution, free chlorine 0.2–5 mg/L, and E. coli 0 CFU/100mL. A narrower/wider severe band produces the outside-reference state; intermediate deviations require attention. These are configurable-product starting points, not a substitute for applicable local standards, validated methods, laboratory accreditation or expert review.

## API
- `GET /api/v1/organizations/:organizationId/water-quality/samples` — paginated tenant-scoped register with outcome/source/asset filters.
- `POST .../water-quality/samples` — register a sample against a non-retired asset in the active utility.
- `POST .../water-quality/samples/:sampleId/results` — record first laboratory result set and deterministic screening outcome.

Tenant identity is derived from the authenticated active membership. Client-supplied organization identifiers do not grant access. Sample number uniqueness and tenant/time indexes support integrity and retrieval.

## Boundaries
No live laboratory interface, chain-of-custody signature, sensor ingestion, public-health alerting, regulatory reporting or compliance certification is claimed. Results are operator-entered and must be reviewed by qualified personnel.
