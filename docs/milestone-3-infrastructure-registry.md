# Milestone 3 — Infrastructure & Service-Zone Registry

## Outcome
Establish a tenant-isolated inventory of physical water utility infrastructure and the service zones used to organize operations. Every organization-owned query is scoped using the active membership resolved by the API. A client-supplied organization identifier is only a route selector, never proof of access.

## Domain records

### Service zone
- Organization, unique organization-level code, name, optional description and area/locality label.
- Active/inactive status.
- Compound unique index on organization + code; supporting organization/status/name index.

### Utility asset
- Organization, unique organization-level asset tag, name and category.
- Supported categories: pump, pipe, valve, reservoir, treatment plant, meter, sensor, hydrant and other.
- Optional description, serial number, manufacturer, model, installation date and owning team.
- Criticality: low, medium, high or critical.
- Status: active, inactive, maintenance or retired.
- Optional service-zone reference, validated against an active zone in the same organization.
- Optional GeoJSON Point coordinates, stored as longitude/latitude and range-validated.
- Compound indexes support tenant-scoped tag uniqueness, zone/status, category/criticality and name lookups.

## API

All routes require an authenticated user and an active organization membership.

| Method | Route | Permission | Purpose |
|---|---|---|---|
| GET | `/api/v1/organizations/:organizationId/service-zones` | `zones:read` | List service zones |
| POST | `/api/v1/organizations/:organizationId/service-zones` | `zones:manage` | Create service zone |
| PATCH | `/api/v1/organizations/:organizationId/service-zones/:zoneId` | `zones:manage` | Update zone details/status |
| GET | `/api/v1/organizations/:organizationId/assets` | `assets:read` | Paginated, searchable and filterable asset inventory |
| POST | `/api/v1/organizations/:organizationId/assets` | `assets:manage` | Register asset |
| GET | `/api/v1/organizations/:organizationId/assets/:assetId` | `assets:read` | Read tenant-owned asset |
| PATCH | `/api/v1/organizations/:organizationId/assets/:assetId` | `assets:manage` | Update tenant-owned asset |

Asset list query parameters: `page`, `limit` (1–100), `search` (tag/name/serial), `status`, `category`, `criticality` and `serviceZoneId`.

## Authorization matrix

- Owner and utility administrator: read and manage assets and service zones.
- Operations manager: read and manage assets and service zones.
- Field technician: read assets and service zones; no registry writes.
- Water-quality officer: read assets and service zones.
- Auditor and read-only analyst: read assets and service zones.
- Customer-service agent: read service zones only.

These are organization-level permissions. Fine-grained field assignments and asset-specific approval authority are not implied.

## Validation and security
- Asset tags and zone codes are normalized to uppercase and unique within an organization.
- A referenced service zone must exist, be active and belong to the same organization.
- Longitude and latitude must be supplied together and remain within geographic bounds.
- Cross-tenant records are concealed with not-found responses.
- Duplicate tags/codes return conflict responses; invalid zone assignments return a validation error.
- Every read/write is filtered by the server-resolved organization ID.

## Frontend
The authenticated utility workspace includes service-zone creation, asset registration, inventory search, category/status filters, zone display and criticality/status summaries. The UI hides write forms for read-only roles; API permissions remain authoritative.

## Verification
MongoDB-backed integration tests cover cross-tenant asset concealment, foreign-zone rejection, technician read-only access and tenant-level uniqueness for asset tags and zone codes. CI runs lint/typecheck, integration tests and builds.

## Explicitly out of scope
No GIS boundary polygons, live SCADA/IoT ingestion, telemetry, leak detection, maintenance/work orders, water-quality sampling/certification, customer billing, mobile offline synchronization or external asset-system integration is implemented in this milestone.
