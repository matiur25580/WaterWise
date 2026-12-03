# M13 — Water Quality Exception Investigation & Corrective Verification

## Outcome
Track the investigation, corrective response, and independent verification of recorded water-quality threshold exceptions.

## Acceptance criteria
- Create tenant-scoped investigation cases from recorded sample results and versioned site/parameter standards.
- Snapshot sample provenance, measured value/unit, threshold version, severity classification, and affected service zone.
- Capture root-cause category, containment action, accountable owner, due date, and safe evidence-reference metadata.
- Require independent reviewer verification of corrective action and a reasoned outcome: effective, ineffective, or more evidence required.
- Preserve original sample and threshold data; never rewrite measurements during investigation.
- Enforce guarded lifecycle, optimistic concurrency, append-only events, and tenant-scoped authorization.
- Add bounded APIs, exception queue, case detail workflow, and tests for unit/threshold determinism, reviewer separation, and tenant isolation.

## Boundaries
No sensor integration, laboratory certification, public health determination, regulatory filing, or automatic declaration that water is safe.

## Implemented design
- Standards are organization-scoped and versioned by parameter and source type. A new version is published only after the prior active version is retired.
- Each sample assessment uses the active standard effective at the sample's test timestamp. The server calculates the classification and severity.
- Case creation stores an immutable assessment snapshot containing sample provenance, measured values, units, standard IDs/versions, bounds, asset identity and service-zone context.
- Cases require a root-cause category, active same-utility accountable owner, due date and safe evidence pointers.
- Verification outcomes are explicit: effective, ineffective, or more evidence required. The case creator and accountable owner cannot verify the case.
- The API retains actor-attributed case events and uses conditional state updates to reject stale decisions.

## Validation
Exact-head GitHub Actions validation is required before this milestone can be marked complete. No claim of production deployment, laboratory certification, regulatory compliance or public-health determination is made.
