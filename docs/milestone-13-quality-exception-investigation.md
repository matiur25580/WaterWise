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