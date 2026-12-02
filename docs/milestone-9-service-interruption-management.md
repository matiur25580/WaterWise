# Milestone 9 — Service Interruption & Restoration Management

## Purpose
Provide a tenant-scoped operational register for planned maintenance outages and emergency water-supply interruptions. Utilities can identify affected service zones, record expected restoration windows and preserve an actor-attributed activation/restoration timeline.

## Capabilities
- Create planned or emergency interruption records with organization-unique reference, severity, description, planned start, expected restoration and estimated affected-connection count.
- Link one or more active service zones belonging to the authenticated utility.
- Reject duplicate zone references and overlapping planned interruptions for the same zone.
- Enforce the lifecycle: planned → active → restored, or planned → cancelled.
- Record actual start/restoration timestamps and a mandatory reason/note for each transition.
- Retain append-only lifecycle events and provide paginated tenant-scoped interruption history.
- Provide a responsive utility workspace for planning and operational status updates.

## Authorization
- service_interruption:manage is limited to owner, utility administrator and operations manager.
- service_interruption:read is granted to utility operational, service and audit roles according to their existing read access.
- Organization and zone ownership are derived from active membership; client-supplied organization IDs are not trusted.

## Explicit boundaries
This milestone records operational plans and field-confirmed status only. It does not send customer SMS/email/voice notifications, operate valves, ingest SCADA/AMI/IoT telemetry, calculate hydraulic impacts, determine water quality, or independently confirm pressure restoration. Estimated affected connections are operator-entered planning metadata, not verified customer counts. Utilities remain responsible for customer communications, public-health guidance and regulatory reporting.

## Validation
MongoDB-backed integration tests cover tenant-owned zone references, overlapping planned interruption rejection, planned → active → restored lifecycle, event immutability and cross-tenant denial.
