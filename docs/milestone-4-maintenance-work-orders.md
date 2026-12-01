# Milestone 4 — Field Maintenance & Work Orders

## Outcome
Introduce a controlled maintenance workflow linked to the tenant-owned infrastructure registry. Utility operators can raise work, assign it to active field technicians, track permitted state transitions and retain an append-only event timeline.

## Work-order record
Each work order belongs to one organization and one non-retired utility asset. It stores:
- Organization-unique human-readable work-order number.
- Asset and inherited service-zone reference.
- Corrective, preventive, inspection or emergency work type.
- Title, description and low/normal/high/urgent priority.
- Open, assigned, in-progress, on-hold, completed or cancelled status.
- Requesting user, optional assigned field-technician membership, due/scheduled timestamps and completion metadata.
- Compound indexes for organization/number uniqueness, organization/status/priority/due date, organization/asset and organization/assignee/status.

## Append-only event history
WorkOrderEvent records creation, assignment, status transitions, comments and completion. Each event captures organization, work order, actor, event type, optional from/to status and message. The API exposes history as read-only; it does not expose update/delete operations for events.

## API
All endpoints require authentication and active organization membership.

| Method | Route | Permission | Purpose |
|---|---|---|---|
| GET | `/api/v1/organizations/:organizationId/work-orders` | `maintenance:read` | Paginated work-order list; status, priority, asset and assignee filters |
| POST | `/api/v1/organizations/:organizationId/work-orders` | `maintenance:manage` | Create work order for a tenant-owned non-retired asset |
| GET | `/api/v1/organizations/:organizationId/work-orders/:workOrderId` | `maintenance:read` | Read work order and immutable event timeline |
| POST | `.../:workOrderId/assign` | `maintenance:assign` | Assign to an active field technician in the same utility |
| POST | `.../:workOrderId/transition` | `maintenance:update_assigned` | Apply a validated lifecycle transition |
| POST | `.../:workOrderId/comments` | `maintenance:update_assigned` | Append a work-order comment event |

## Lifecycle
- Open → assigned or cancelled.
- Assigned → in progress, on hold or cancelled.
- In progress → on hold or completed.
- On hold → in progress or cancelled.
- Completed and cancelled are terminal.
- Completion requires a non-empty summary of at least five characters.
- Work-order numbers are unique within an organization.
- An asset must belong to the same organization and must not be retired.
- Assignment target must be an active field-technician membership in that same organization.

## Authorization
- Owners, utility administrators and operations managers can create, assign, view and transition work orders.
- Field technicians can view and update only work orders assigned to their own active membership. List and detail endpoints enforce this restriction server-side.
- Water-quality officers, auditors and read-only analysts have read-only visibility at the organization level.
- Customer-service agents do not receive maintenance permissions.
- A route organization ID never grants tenant access; membership is resolved from the authenticated actor.

## Frontend
The authenticated workspace provides work-order creation, priority/type selection, asset selection, technician assignment, status controls, completion summary capture, filters and event-history display. UI controls are role-aware; the API remains authoritative.

## Verification
MongoDB-backed integration tests cover tenant concealment, technician list scoping, technician assignment and completion, required completion summaries, event sequence and invalid lifecycle transitions.

## Out of scope
No spare-parts inventory, purchase orders, contractor/vendor portal, route optimization, technician GPS tracking, mobile offline synchronization, external CMMS/ERP integration, sensor-triggered automation or predictive maintenance is implemented.
