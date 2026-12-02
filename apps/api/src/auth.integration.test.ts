import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import { app } from "./app.js";
import { env } from "./config/env.js";
import { User } from "./models/user.js";
import { Organization } from "./models/organization.js";
import { Membership } from "./models/membership.js";
import { RefreshSession } from "./models/refresh-session.js";
import { ServiceZone } from "./models/service-zone.js";
import { UtilityAsset } from "./models/utility-asset.js";
import { WorkOrder } from "./models/work-order.js";
import { WorkOrderEvent } from "./models/work-order-event.js";
import { MeterReading } from "./models/meter-reading.js";
import { WaterBalanceReport } from "./models/water-balance-report.js";
import { LeakIncident } from "./models/leak-incident.js";
import { LeakIncidentEvent } from "./models/leak-incident-event.js";
import { ServiceInterruption } from "./models/service-interruption.js";
import { ServiceInterruptionEvent } from "./models/service-interruption-event.js";

const origin = env.CLIENT_ORIGIN;
const password = "WaterUtilityPass123";

async function register(email: string, displayName: string) {
  return request(app).post("/api/v1/auth/register").set("Origin", origin).send({ email, displayName, password });
}

function cookieFrom(response: { headers: { 'set-cookie'?: string[] } }): string {
  const header = response.headers["set-cookie"];
  if (!header || !header[0]) throw new Error("Expected refresh cookie");
  return header[0].split(";")[0];
}

beforeAll(async () => {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
});
beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  await Promise.all([User.syncIndexes(), Organization.syncIndexes(), Membership.syncIndexes(), RefreshSession.syncIndexes(), ServiceZone.syncIndexes(), UtilityAsset.syncIndexes(), WorkOrder.syncIndexes(), WorkOrderEvent.syncIndexes(), MeterReading.syncIndexes(), WaterBalanceReport.syncIndexes(), LeakIncident.syncIndexes(), LeakIncidentEvent.syncIndexes(), ServiceInterruption.syncIndexes(), ServiceInterruptionEvent.syncIndexes(), ServiceInterruption.syncIndexes(), ServiceInterruptionEvent.syncIndexes()]);
});
afterAll(async () => {
  await mongoose.disconnect();
});

describe("WaterWise identity and tenant integration", () => {
  it("rotates refresh tokens and revokes the family after reuse", async () => {
    const registration = await register("owner@northwater.example", "North Water Owner");
    expect(registration.status).toBe(201);
    expect(registration.body.data.user.email).toBe("owner@northwater.example");
    expect(registration.body.data.user.passwordHash).toBeUndefined();
    const oldCookie = cookieFrom(registration);

    const attempts = await Promise.all([
      request(app).post("/api/v1/auth/refresh").set("Origin", origin).set("Cookie", oldCookie),
      request(app).post("/api/v1/auth/refresh").set("Origin", origin).set("Cookie", oldCookie)
    ]);
    const replayDetected = attempts.some(response =>
      response.status === 401 && response.body.error.code === "REFRESH_REUSE_DETECTED"
    );
    expect(replayDetected).toBe(true);
    const rotated = attempts.find(response => response.status === 200);
    if (rotated) {
      expect(rotated.body.data.accessToken).toBeTruthy();
      const newCookie = cookieFrom(rotated);
      const revokedReplacement = await request(app).post("/api/v1/auth/refresh")
        .set("Origin", origin).set("Cookie", newCookie);
      expect(revokedReplacement.status).toBe(401);
    }
  });

  it("creates owner membership and blocks access from a different tenant", async () => {
    const owner = await register("owner@district.example", "District Owner");
    const outsider = await register("outsider@other.example", "Outside User");
    const ownerToken = owner.body.data.accessToken as string;
    const outsiderToken = outsider.body.data.accessToken as string;

    const created = await request(app).post("/api/v1/organizations")
      .set("Authorization", `Bearer ${ownerToken}`).send({ name: "River District Water" });
    expect(created.status).toBe(201);
    const organizationId = created.body.data.organization.id as string;

    const ownerView = await request(app).get(`/api/v1/organizations/${organizationId}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(ownerView.status).toBe(200);
    expect(ownerView.body.data.role).toBe("owner");

    const crossTenant = await request(app).get(`/api/v1/organizations/${organizationId}`)
      .set("Authorization", `Bearer ${outsiderToken}`);
    expect(crossTenant.status).toBe(404);
  });

  it("limits utility membership management and prevents owner removal", async () => {
    const owner = await register("owner@utility.example", "Utility Owner");
    const technician = await register("tech@utility.example", "Field Technician");
    const ownerToken = owner.body.data.accessToken as string;
    const technicianToken = technician.body.data.accessToken as string;
    const created = await request(app).post("/api/v1/organizations")
      .set("Authorization", `Bearer ${ownerToken}`).send({ name: "Coastal Water Authority" });
    const organizationId = created.body.data.organization.id as string;

    const added = await request(app).post(`/api/v1/organizations/${organizationId}/members`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ email: "tech@utility.example", role: "field_technician" });
    expect(added.status).toBe(201);

    const forbiddenMembers = await request(app).get(`/api/v1/organizations/${organizationId}/members`)
      .set("Authorization", `Bearer ${technicianToken}`);
    expect(forbiddenMembers.status).toBe(403);

    const members = await request(app).get(`/api/v1/organizations/${organizationId}/members`)
      .set("Authorization", `Bearer ${ownerToken}`);
    const ownerMembership = members.body.data.find((item: { role: string }) => item.role === "owner");
    const ownerRemoval = await request(app).delete(`/api/v1/organizations/${organizationId}/members/${ownerMembership._id}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(ownerRemoval.status).toBe(409);
    expect(ownerRemoval.body.error.code).toBe("OWNER_TRANSFER_REQUIRED");
  });

  it("enforces normalized email uniqueness at the database layer", async () => {
    expect((await register("duplicate@utility.example", "First User")).status).toBe(201);
    const duplicate = await register("DUPLICATE@UTILITY.EXAMPLE", "Second User");
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("EMAIL_EXISTS");
  });

  it("isolates utility assets and service zones by tenant and enforces read-only technician access", async () => {
    const owner = await register("registry-owner@water.example", "Registry Owner");
    const outsider = await register("registry-outsider@water.example", "Registry Outsider");
    const technician = await register("registry-tech@water.example", "Registry Technician");
    const ownerToken = owner.body.data.accessToken as string;
    const outsiderToken = outsider.body.data.accessToken as string;
    const technicianToken = technician.body.data.accessToken as string;
    const created = await request(app).post("/api/v1/organizations").set("Authorization", `Bearer ${ownerToken}`).send({ name: "Harbor Water Utility" });
    expect(created.status).toBe(201);
    const organizationId = created.body.data.organization.id as string;
    const zone = await request(app).post(`/api/v1/organizations/${organizationId}/service-zones`).set("Authorization", `Bearer ${ownerToken}`).send({ code: "NORTH-01", name: "Northern Service Zone", areaName: "North District" });
    expect(zone.status).toBe(201);
    const asset = await request(app).post(`/api/v1/organizations/${organizationId}/assets`).set("Authorization", `Bearer ${ownerToken}`).send({ assetTag: "PUMP-1001", name: "North intake pump", category: "pump", criticality: "high", serviceZoneId: zone.body.data.zone._id, longitude: 88.36, latitude: 22.57 });
    expect(asset.status).toBe(201);
    expect(asset.body.data.asset.organization.toString()).toBe(organizationId);
    const crossTenant = await request(app).get(`/api/v1/organizations/${organizationId}/assets`).set("Authorization", `Bearer ${outsiderToken}`);
    expect(crossTenant.status).toBe(404);
    const invalidZone = await request(app).post(`/api/v1/organizations/${organizationId}/assets`).set("Authorization", `Bearer ${ownerToken}`).send({ assetTag: "PUMP-1002", name: "Foreign zone pump", category: "pump", serviceZoneId: new mongoose.Types.ObjectId().toString() });
    expect(invalidZone.status).toBe(400);
    const added = await request(app).post(`/api/v1/organizations/${organizationId}/members`).set("Authorization", `Bearer ${ownerToken}`).send({ email: "registry-tech@water.example", role: "field_technician" });
    expect(added.status).toBe(201);
    const technicianRead = await request(app).get(`/api/v1/organizations/${organizationId}/assets`).set("Authorization", `Bearer ${technicianToken}`);
    expect(technicianRead.status).toBe(200);
    expect(technicianRead.body.data.items).toHaveLength(1);
    const technicianWrite = await request(app).post(`/api/v1/organizations/${organizationId}/assets`).set("Authorization", `Bearer ${technicianToken}`).send({ assetTag: "PUMP-1003", name: "Unauthorized pump", category: "pump" });
    expect(technicianWrite.status).toBe(403);
  });

  it("enforces unique asset tags and service-zone codes within a utility", async () => {
    const owner = await register("registry-unique@water.example", "Registry Owner");
    const token = owner.body.data.accessToken as string;
    const created = await request(app).post("/api/v1/organizations").set("Authorization", `Bearer ${token}`).send({ name: "Unique Water Utility" });
    const organizationId = created.body.data.organization.id as string;
    const path = `/api/v1/organizations/${organizationId}`;
    expect((await request(app).post(path + "/service-zones").set("Authorization", `Bearer ${token}`).send({ code: "ZONE-A", name: "Zone A" })).status).toBe(201);
    const duplicateZone = await request(app).post(path + "/service-zones").set("Authorization", `Bearer ${token}`).send({ code: "zone-a", name: "Duplicate Zone" });
    expect(duplicateZone.status).toBe(409);
    expect((await request(app).post(path + "/assets").set("Authorization", `Bearer ${token}`).send({ assetTag: "METER-1", name: "Main meter", category: "meter" })).status).toBe(201);
    const duplicateAsset = await request(app).post(path + "/assets").set("Authorization", `Bearer ${token}`).send({ assetTag: "meter-1", name: "Duplicate meter", category: "meter" });
    expect(duplicateAsset.status).toBe(409);
  });


  it("creates, assigns and completes asset work orders with append-only history and technician scope", async () => {
    const owner = await register("maintenance-owner@water.example", "Maintenance Owner");
    const technician = await register("maintenance-tech@water.example", "Maintenance Technician");
    const outsider = await register("maintenance-outsider@water.example", "Outside Technician");
    const ownerToken = owner.body.data.accessToken as string;
    const techToken = technician.body.data.accessToken as string;
    const outsiderToken = outsider.body.data.accessToken as string;
    const org = await request(app).post("/api/v1/organizations").set("Authorization", `Bearer ${ownerToken}`).send({ name: "Maintenance Utility" });
    const organizationId = org.body.data.organization.id as string;
    const asset = await request(app).post(`/api/v1/organizations/${organizationId}/assets`).set("Authorization", `Bearer ${ownerToken}`).send({ assetTag: "PUMP-M4", name: "Main pumping station", category: "pump", criticality: "high" });
    expect(asset.status).toBe(201);
    const added = await request(app).post(`/api/v1/organizations/${organizationId}/members`).set("Authorization", `Bearer ${ownerToken}`).send({ email: "maintenance-tech@water.example", role: "field_technician" });
    expect(added.status).toBe(201);
    const path = `/api/v1/organizations/${organizationId}/work-orders`;
    const created = await request(app).post(path).set("Authorization", `Bearer ${ownerToken}`).send({ workOrderNumber: "WO-2026-001", assetId: asset.body.data.asset._id, title: "Inspect pump vibration", description: "Investigate abnormal vibration reported by the operations team.", type: "inspection", priority: "high" });
    expect(created.status).toBe(201);
    const outsiderList = await request(app).get(path).set("Authorization", `Bearer ${outsiderToken}`);
    expect(outsiderList.status).toBe(404);
    const techBeforeAssignment = await request(app).get(path).set("Authorization", `Bearer ${techToken}`);
    expect(techBeforeAssignment.status).toBe(200);
    expect(techBeforeAssignment.body.data.items).toHaveLength(0);
    const assigned = await request(app).post(path + `/${created.body.data.workOrder._id}/assign`).set("Authorization", `Bearer ${ownerToken}`).send({ membershipId: added.body.data.id });
    expect(assigned.status).toBe(200);
    expect(assigned.body.data.workOrder.status).toBe("assigned");
    const techList = await request(app).get(path).set("Authorization", `Bearer ${techToken}`);
    expect(techList.body.data.items).toHaveLength(1);
    const started = await request(app).post(path + `/${created.body.data.workOrder._id}/transition`).set("Authorization", `Bearer ${techToken}`).send({ status: "in_progress" });
    expect(started.status).toBe(200);
    const incomplete = await request(app).post(path + `/${created.body.data.workOrder._id}/transition`).set("Authorization", `Bearer ${techToken}`).send({ status: "completed" });
    expect(incomplete.status).toBe(400);
    const completed = await request(app).post(path + `/${created.body.data.workOrder._id}/transition`).set("Authorization", `Bearer ${techToken}`).send({ status: "completed", completionSummary: "Vibration checked; coupling tightened and follow-up reading recorded." });
    expect(completed.status).toBe(200);
    expect(completed.body.data.workOrder.status).toBe("completed");
    const detail = await request(app).get(path + `/${created.body.data.workOrder._id}`).set("Authorization", `Bearer ${techToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.events.map((event: { eventType: string }) => event.eventType)).toEqual(["created", "assigned", "status_changed", "completed"]);
    const unauthorizedDetail = await request(app).get(path + `/${created.body.data.workOrder._id}`).set("Authorization", `Bearer ${outsiderToken}`);
    expect(unauthorizedDetail.status).toBe(404);
  });

  it("rejects invalid work-order status transitions and duplicate utility work-order numbers", async () => {
    const owner = await register("maintenance-rules@water.example", "Maintenance Rules Owner");
    const token = owner.body.data.accessToken as string;
    const org = await request(app).post("/api/v1/organizations").set("Authorization", `Bearer ${token}`).send({ name: "Work Order Rules Utility" });
    const organizationId = org.body.data.organization.id as string;
    const asset = await request(app).post(`/api/v1/organizations/${organizationId}/assets`).set("Authorization", `Bearer ${token}`).send({ assetTag: "VALVE-M4", name: "District isolation valve", category: "valve" });
    const path = `/api/v1/organizations/${organizationId}/work-orders`;
    const payload = { workOrderNumber: "WO-RULE-1", assetId: asset.body.data.asset._id, title: "Check valve condition", description: "Inspect the isolation valve for leakage and safe operation.", type: "corrective" };
    const created = await request(app).post(path).set("Authorization", `Bearer ${token}`).send(payload);
    expect(created.status).toBe(201);
    const duplicate = await request(app).post(path).set("Authorization", `Bearer ${token}`).send(payload);
    expect(duplicate.status).toBe(409);
    const invalidTransition = await request(app).post(path + `/${created.body.data.workOrder._id}/transition`).set("Authorization", `Bearer ${token}`).send({ status: "completed", completionSummary: "Not allowed before assignment and work starts." });
    expect(invalidTransition.status).toBe(409);
  });

  it("persists leak response and meter-based water-loss reports with tenant isolation", async () => {
    const owner = await register("m8-owner@water.example", "Water Loss Owner");
    const outsider = await register("m8-outsider@water.example", "Outside Utility User");
    expect(owner.status).toBe(201);
    expect(outsider.status).toBe(201);
    const ownerToken = owner.body.data.accessToken as string;
    const outsiderToken = outsider.body.data.accessToken as string;
    const created = await request(app).post("/api/v1/organizations")
      .set("Authorization", `Bearer ${ownerToken}`).send({ name: "M8 Water Loss Utility" });
    expect(created.status).toBe(201);
    const organizationId = created.body.data.organization.id as string;
    const base = `/api/v1/organizations/${organizationId}`;
    const systemMeter = await request(app).post(base + "/assets").set("Authorization", `Bearer ${ownerToken}`)
      .send({ assetTag: "M8-INPUT", name: "District input meter", category: "meter" });
    const consumptionMeter = await request(app).post(base + "/assets").set("Authorization", `Bearer ${ownerToken}`)
      .send({ assetTag: "M8-CONSUMPTION", name: "Authorized consumption meter", category: "meter" });
    const pump = await request(app).post(base + "/assets").set("Authorization", `Bearer ${ownerToken}`)
      .send({ assetTag: "M8-PUMP", name: "North district pump", category: "pump" });
    expect(systemMeter.status).toBe(201);
    expect(consumptionMeter.status).toBe(201);
    expect(pump.status).toBe(201);
    const readings = base + "/meter-readings";
    for (const [meterId, first, second] of [
      [systemMeter.body.data.asset._id, 0, 1000],
      [consumptionMeter.body.data.asset._id, 0, 760]
    ] as const) {
      expect((await request(app).post(readings).set("Authorization", `Bearer ${ownerToken}`).send({
        meterId, readAt: "2026-01-01T00:00:00.000Z", readingM3: first
      })).status).toBe(201);
      expect((await request(app).post(readings).set("Authorization", `Bearer ${ownerToken}`).send({
        meterId, readAt: "2026-01-02T00:00:00.000Z", readingM3: second
      })).status).toBe(201);
    }
    const report = await request(app).post(base + "/water-balance/reports")
      .set("Authorization", `Bearer ${ownerToken}`).send({
        from: "2026-01-01T00:00:00.000Z", to: "2026-01-03T00:00:00.000Z",
        systemInputMeterIds: [systemMeter.body.data.asset._id],
        authorizedConsumptionMeterIds: [consumptionMeter.body.data.asset._id]
      });
    expect(report.status).toBe(201);
    expect(report.body.data.report.systemInputM3).toBe(1000);
    expect(report.body.data.report.authorizedConsumptionM3).toBe(760);
    expect(report.body.data.report.nonRevenueWaterM3).toBe(240);
    expect(report.body.data.report.nonRevenueWaterPercent).toBe(24);
    const overlap = await request(app).post(base + "/water-balance/reports")
      .set("Authorization", `Bearer ${ownerToken}`).send({
        from: "2026-01-02T00:00:00.000Z", to: "2026-01-04T00:00:00.000Z",
        systemInputMeterIds: [systemMeter.body.data.asset._id],
        authorizedConsumptionMeterIds: [consumptionMeter.body.data.asset._id]
      });
    expect(overlap.status).toBe(409);
    const incident = await request(app).post(base + "/leak-incidents")
      .set("Authorization", `Bearer ${ownerToken}`).send({
        incidentNumber: "M8-LEAK-001", assetId: pump.body.data.asset._id,
        incidentType: "visible_leak", source: "field_observation", severity: "high",
        title: "North district main leak", description: "Visible water loss near the pump discharge line.",
        reportedAt: "2026-01-02T12:00:00.000Z", estimatedLossM3: 35
      });
    expect(incident.status).toBe(201);
    expect(incident.body.data.incident.status).toBe("reported");
    expect(await LeakIncidentEvent.countDocuments({ organization: organizationId, incident: incident.body.data.incident._id })).toBe(1);
    const summary = await request(app).get(base + "/water-loss/summary?from=2026-01-01T00:00:00.000Z&to=2026-01-04T00:00:00.000Z")
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(summary.status).toBe(200);
    expect(summary.body.data.reportCount).toBe(1);
    expect(summary.body.data.nonRevenueWaterM3).toBe(240);
    expect(summary.body.data.incidents.total).toBe(1);
    expect((await request(app).get(base + "/water-balance/reports").set("Authorization", `Bearer ${outsiderToken}`)).status).toBe(404);
    expect((await request(app).get(base + "/leak-incidents").set("Authorization", `Bearer ${outsiderToken}`)).status).toBe(404);
  });

  it("records planned service interruptions, prevents overlapping zone schedules and audits restoration", async () => {
    const owner = await register("m9-outage-owner@water.example", "Service Interruption Owner");
    const outsider = await register("m9-outage-outsider@water.example", "Other Utility User");
    expect(owner.status).toBe(201);
    expect(outsider.status).toBe(201);
    const ownerToken = owner.body.data.accessToken as string;
    const outsiderToken = outsider.body.data.accessToken as string;
    const ownerOrg = await request(app).post("/api/v1/organizations").set("Authorization", `Bearer ${ownerToken}`).send({ name: "M9 North Utility" });
    const outsiderOrg = await request(app).post("/api/v1/organizations").set("Authorization", `Bearer ${outsiderToken}`).send({ name: "M9 South Utility" });
    expect(ownerOrg.status).toBe(201);
    expect(outsiderOrg.status).toBe(201);
    const organizationId = ownerOrg.body.data.organization.id as string;
    const outsiderOrganizationId = outsiderOrg.body.data.organization.id as string;
    const ownerBase = `/api/v1/organizations/${organizationId}`;
    const outsiderBase = `/api/v1/organizations/${outsiderOrganizationId}`;
    const ownerHeaders = { Authorization: `Bearer ${ownerToken}` };
    const outsiderHeaders = { Authorization: `Bearer ${outsiderToken}` };
    const zone = await request(app).post(ownerBase + "/service-zones").set(ownerHeaders).send({ code: "M9-NORTH", name: "North Distribution Zone", areaName: "North District" });
    const foreignZone = await request(app).post(outsiderBase + "/service-zones").set(outsiderHeaders).send({ code: "M9-SOUTH", name: "South Distribution Zone" });
    expect(zone.status).toBe(201);
    expect(foreignZone.status).toBe(201);
    const payload = { reference: "OUTAGE-2027-001", title: "North district main replacement", description: "Planned replacement of the north district trunk valve and isolation equipment.", type: "planned", severity: "high", zoneIds: [zone.body.data.zone._id], plannedStartAt: "2027-03-10T01:00:00.000Z", expectedRestoreAt: "2027-03-10T06:00:00.000Z", estimatedAffectedConnections: 2400 };
    const created = await request(app).post(ownerBase + "/service-interruptions").set(ownerHeaders).send(payload);
    expect(created.status).toBe(201);
    const interruptionId = String(created.body.data.item._id);
    const overlapping = await request(app).post(ownerBase + "/service-interruptions").set(ownerHeaders).send({ ...payload, reference: "OUTAGE-2027-002", plannedStartAt: "2027-03-10T04:00:00.000Z", expectedRestoreAt: "2027-03-10T08:00:00.000Z" });
    expect(overlapping.status).toBe(409);
    expect(overlapping.body.error.code).toBe("SERVICE_INTERRUPTION_OVERLAP");
    const foreignZoneAttempt = await request(app).post(ownerBase + "/service-interruptions").set(ownerHeaders).send({ ...payload, reference: "OUTAGE-2027-003", zoneIds: [foreignZone.body.data.zone._id] });
    expect(foreignZoneAttempt.status).toBe(404);
    const list = await request(app).get(ownerBase + "/service-interruptions?status=planned").set(ownerHeaders);
    expect(list.status).toBe(200);
    expect(list.body.data.items).toHaveLength(1);
    const activated = await request(app).patch(ownerBase + `/service-interruptions/${interruptionId}/status`).set(ownerHeaders).send({ status: "active", note: "Field crew confirmed valve isolation and work commencement." });
    expect(activated.status).toBe(200);
    expect(activated.body.data.item.status).toBe("active");
    const restored = await request(app).patch(ownerBase + `/service-interruptions/${interruptionId}/status`).set(ownerHeaders).send({ status: "restored", note: "Pressure checks passed and supply was restored to the affected zone." });
    expect(restored.status).toBe(200);
    expect(restored.body.data.item.status).toBe("restored");
    const history = await request(app).get(ownerBase + `/service-interruptions/${interruptionId}/events`).set(ownerHeaders);
    expect(history.status).toBe(200);
    expect(history.body.data.items.map((event: { action: string }) => event.action)).toEqual(["planned", "activated", "restored"]);
    expect(await ServiceInterruptionEvent.countDocuments({ interruption: interruptionId })).toBe(3);
    await expect(ServiceInterruptionEvent.updateOne({ interruption: interruptionId }, { $set: { note: "tampered" } })).rejects.toThrow("Service interruption events are append-only");
    expect((await request(app).get(ownerBase + "/service-interruptions").set(outsiderHeaders)).status).toBe(404);
    expect((await request(app).get(ownerBase + "/service-interruptions/" + interruptionId + "/events").set(outsiderHeaders)).status).toBe(404);
  });

  it("records planned service interruptions, prevents overlapping zone schedules and audits restoration", async () => {
    const owner = await register("m9-outage-owner@water.example", "Service Interruption Owner");
    const outsider = await register("m9-outage-outsider@water.example", "Other Utility User");
    expect(owner.status).toBe(201);
    expect(outsider.status).toBe(201);
    const ownerToken = owner.body.data.accessToken as string;
    const outsiderToken = outsider.body.data.accessToken as string;
    const ownerOrg = await request(app).post("/api/v1/organizations").set("Authorization", `Bearer ${ownerToken}`).send({ name: "M9 North Utility" });
    const outsiderOrg = await request(app).post("/api/v1/organizations").set("Authorization", `Bearer ${outsiderToken}`).send({ name: "M9 South Utility" });
    expect(ownerOrg.status).toBe(201);
    expect(outsiderOrg.status).toBe(201);
    const organizationId = ownerOrg.body.data.organization.id as string;
    const outsiderOrganizationId = outsiderOrg.body.data.organization.id as string;
    const ownerBase = `/api/v1/organizations/${organizationId}`;
    const outsiderBase = `/api/v1/organizations/${outsiderOrganizationId}`;
    const ownerHeaders = { Authorization: `Bearer ${ownerToken}` };
    const outsiderHeaders = { Authorization: `Bearer ${outsiderToken}` };
    const zone = await request(app).post(ownerBase + "/service-zones").set(ownerHeaders).send({ code: "M9-NORTH", name: "North Distribution Zone", areaName: "North District" });
    const foreignZone = await request(app).post(outsiderBase + "/service-zones").set(outsiderHeaders).send({ code: "M9-SOUTH", name: "South Distribution Zone" });
    expect(zone.status).toBe(201);
    expect(foreignZone.status).toBe(201);
    const payload = { reference: "OUTAGE-2027-001", title: "North district main replacement", description: "Planned replacement of the north district trunk valve and isolation equipment.", type: "planned", severity: "high", zoneIds: [zone.body.data.zone._id], plannedStartAt: "2027-03-10T01:00:00.000Z", expectedRestoreAt: "2027-03-10T06:00:00.000Z", estimatedAffectedConnections: 2400 };
    const created = await request(app).post(ownerBase + "/service-interruptions").set(ownerHeaders).send(payload);
    expect(created.status).toBe(201);
    const interruptionId = String(created.body.data.item._id);
    const overlapping = await request(app).post(ownerBase + "/service-interruptions").set(ownerHeaders).send({ ...payload, reference: "OUTAGE-2027-002", plannedStartAt: "2027-03-10T04:00:00.000Z", expectedRestoreAt: "2027-03-10T08:00:00.000Z" });
    expect(overlapping.status).toBe(409);
    expect(overlapping.body.error.code).toBe("SERVICE_INTERRUPTION_OVERLAP");
    const foreignZoneAttempt = await request(app).post(ownerBase + "/service-interruptions").set(ownerHeaders).send({ ...payload, reference: "OUTAGE-2027-003", zoneIds: [foreignZone.body.data.zone._id] });
    expect(foreignZoneAttempt.status).toBe(404);
    const list = await request(app).get(ownerBase + "/service-interruptions?status=planned").set(ownerHeaders);
    expect(list.status).toBe(200);
    expect(list.body.data.items).toHaveLength(1);
    const activated = await request(app).patch(ownerBase + `/service-interruptions/${interruptionId}/status`).set(ownerHeaders).send({ status: "active", note: "Field crew confirmed valve isolation and work commencement." });
    expect(activated.status).toBe(200);
    expect(activated.body.data.item.status).toBe("active");
    const restored = await request(app).patch(ownerBase + `/service-interruptions/${interruptionId}/status`).set(ownerHeaders).send({ status: "restored", note: "Pressure checks passed and supply was restored to the affected zone." });
    expect(restored.status).toBe(200);
    expect(restored.body.data.item.status).toBe("restored");
    const history = await request(app).get(ownerBase + `/service-interruptions/${interruptionId}/events`).set(ownerHeaders);
    expect(history.status).toBe(200);
    expect(history.body.data.items.map((event: { action: string }) => event.action)).toEqual(["planned", "activated", "restored"]);
    expect(await ServiceInterruptionEvent.countDocuments({ interruption: interruptionId })).toBe(3);
    await expect(ServiceInterruptionEvent.updateOne({ interruption: interruptionId }, { $set: { note: "tampered" } })).rejects.toThrow("Service interruption events are append-only");
    expect((await request(app).get(ownerBase + "/service-interruptions").set(outsiderHeaders)).status).toBe(404);
    expect((await request(app).get(ownerBase + "/service-interruptions/" + interruptionId + "/events").set(outsiderHeaders)).status).toBe(404);
  });

});
