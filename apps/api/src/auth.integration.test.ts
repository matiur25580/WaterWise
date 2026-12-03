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
import { WaterLossAction } from "./models/water-loss-action.js";
import { WaterLossActionEvent } from "./models/water-loss-action-event.js";
import { WaterQualitySample } from "./models/water-quality-sample.js";
import { WaterQualityStandard } from "./models/water-quality-standard.js";
import { WaterQualityExcursion } from "./models/water-quality-excursion.js";
import { WaterQualityExcursionEvent } from "./models/water-quality-excursion-event.js";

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
  await Promise.all([User.syncIndexes(), Organization.syncIndexes(), Membership.syncIndexes(), RefreshSession.syncIndexes(), ServiceZone.syncIndexes(), UtilityAsset.syncIndexes(), WorkOrder.syncIndexes(), WorkOrderEvent.syncIndexes(), MeterReading.syncIndexes(), WaterBalanceReport.syncIndexes(), LeakIncident.syncIndexes(), LeakIncidentEvent.syncIndexes(), WaterLossAction.syncIndexes(), WaterLossActionEvent.syncIndexes(), WaterQualitySample.syncIndexes(), WaterQualityStandard.syncIndexes(), WaterQualityExcursion.syncIndexes(), WaterQualityExcursionEvent.syncIndexes()]);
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

  it("governs water-loss corrective actions with tenant scope and independent verification", async () => {
    const owner=await register("m9-owner@water.example","Water Loss Owner");
    const manager=await register("m9-manager@water.example","Independent Reviewer");
    const technician=await register("m9-tech@water.example","Assigned Technician");
    const outsider=await register("m9-outsider@water.example","Outside Utility User");
    const ownerToken=owner.body.data.accessToken as string,managerToken=manager.body.data.accessToken as string,techToken=technician.body.data.accessToken as string,outsiderToken=outsider.body.data.accessToken as string;
    const org=await request(app).post("/api/v1/organizations").set("Authorization",`Bearer ${ownerToken}`).send({name:"M9 Loss Governance Utility"});
    const organizationId=org.body.data.organization.id as string,base=`/api/v1/organizations/${organizationId}`;
    const managerMember=await request(app).post(base+"/members").set("Authorization",`Bearer ${ownerToken}`).send({email:"m9-manager@water.example",role:"operations_manager"});
    const technicianMember=await request(app).post(base+"/members").set("Authorization",`Bearer ${ownerToken}`).send({email:"m9-tech@water.example",role:"field_technician"});
    expect(managerMember.status).toBe(201);expect(technicianMember.status).toBe(201);
    const input=await request(app).post(base+"/assets").set("Authorization",`Bearer ${ownerToken}`).send({assetTag:"M9-INPUT",name:"District input meter",category:"meter"});
    const consumption=await request(app).post(base+"/assets").set("Authorization",`Bearer ${ownerToken}`).send({assetTag:"M9-CONSUMPTION",name:"Authorized consumption meter",category:"meter"});
    for(const [meterId,first,second] of [[input.body.data.asset._id,0,100],[consumption.body.data.asset._id,0,80]] as const){
      await request(app).post(base+"/meter-readings").set("Authorization",`Bearer ${ownerToken}`).send({meterId,readAt:"2026-01-01T00:00:00.000Z",readingM3:first});
      await request(app).post(base+"/meter-readings").set("Authorization",`Bearer ${ownerToken}`).send({meterId,readAt:"2026-01-02T00:00:00.000Z",readingM3:second});
    }
    const report=await request(app).post(base+"/water-balance/reports").set("Authorization",`Bearer ${ownerToken}`).send({from:"2026-01-01T00:00:00.000Z",to:"2026-01-03T00:00:00.000Z",systemInputMeterIds:[input.body.data.asset._id],authorizedConsumptionMeterIds:[consumption.body.data.asset._id]});
    expect(report.status).toBe(201);
    const actions=base+"/water-loss/actions",payload={reportId:report.body.data.report._id,actionNumber:"M9-ACT-001",title:"Investigate district water loss",description:"Inspect meter boundaries and investigate the unexplained water balance variance.",category:"meter_accuracy",priority:"high",dueAt:"2027-01-15T00:00:00.000Z",assignedMembershipId:technicianMember.body.data.id};
    const created=await request(app).post(actions).set("Authorization",`Bearer ${ownerToken}`).send(payload);
    expect(created.status).toBe(201);expect(created.body.data.action.status).toBe("open");
    expect((await request(app).post(actions).set("Authorization",`Bearer ${ownerToken}`).send(payload)).status).toBe(409);
    expect((await request(app).get(actions).set("Authorization",`Bearer ${outsiderToken}`)).status).toBe(404);
    expect((await request(app).patch(actions+`/${created.body.data.action._id}/status`).set("Authorization",`Bearer ${ownerToken}`).send({status:"ready_for_verification",message:"Attempt to skip investigation"})).status).toBe(409);
    const started=await request(app).patch(actions+`/${created.body.data.action._id}/status`).set("Authorization",`Bearer ${ownerToken}`).send({status:"in_progress",message:"Investigation started by utility operations team"});
    expect(started.status).toBe(200);
    const submitted=await request(app).patch(actions+`/${created.body.data.action._id}/status`).set("Authorization",`Bearer ${ownerToken}`).send({status:"ready_for_verification",message:"Meter boundary inspection completed and corrective work documented"});
    expect(submitted.status).toBe(200);
    const selfVerify=await request(app).post(actions+`/${created.body.data.action._id}/verify`).set("Authorization",`Bearer ${ownerToken}`).send({outcome:"effective",note:"Independent evidence confirms the correction"});
    expect(selfVerify.status).toBe(403);
    const assignedVerify=await request(app).post(actions+`/${created.body.data.action._id}/verify`).set("Authorization",`Bearer ${techToken}`).send({outcome:"effective",note:"Assigned technician cannot self verify"});
    expect(assignedVerify.status).toBe(403);
    const verified=await request(app).post(actions+`/${created.body.data.action._id}/verify`).set("Authorization",`Bearer ${managerToken}`).send({outcome:"effective",note:"Independent review confirms meter mapping evidence and repeatable readings"});
    expect(verified.status).toBe(200);expect(verified.body.data.action.status).toBe("verified");
    expect(verified.body.data.action.verificationOutcome).toBe("effective");
    const events=await request(app).get(actions+`/${created.body.data.action._id}/events`).set("Authorization",`Bearer ${ownerToken}`);
    expect(events.status).toBe(200);expect(events.body.data.items.map((x:{eventType:string})=>x.eventType)).toEqual(["created","status_changed","status_changed","verified"]);
    const summary=await request(app).get(actions+"/summary").set("Authorization",`Bearer ${ownerToken}`);
    expect(summary.status).toBe(200);expect(summary.body.data).toMatchObject({verified:1,active:0});
  });

  it("uses tenant-scoped versioned standards and independently verifies immutable excursion snapshots", async () => {
    const owner = await register("m13-owner@water.example", "M13 Utility Owner");
    const reviewer = await register("m13-reviewer@water.example", "M13 Independent Reviewer");
    const outsider = await register("m13-outsider@water.example", "M13 Outside User");
    const ownerToken = owner.body.data.accessToken as string;
    const reviewerToken = reviewer.body.data.accessToken as string;
    const outsiderToken = outsider.body.data.accessToken as string;
    const created = await request(app).post("/api/v1/organizations").set("Authorization", `Bearer ${ownerToken}`).send({ name: "M13 Standards Utility" });
    expect(created.status).toBe(201);
    const organizationId = created.body.data.organization.id as string;
    const base = `/api/v1/organizations/${organizationId}`;
    const added = await request(app).post(base + "/members").set("Authorization", `Bearer ${ownerToken}`).send({ email: "m13-reviewer@water.example", role: "operations_manager" });
    expect(added.status).toBe(201);
    const members = await request(app).get(base + "/members").set("Authorization", `Bearer ${ownerToken}`);
    const ownerMembership = members.body.data.find((m: { role: string }) => m.role === "owner");
    const ownerId = ownerMembership.user._id as string;

    const asset = await request(app).post(base + "/assets").set("Authorization", `Bearer ${ownerToken}`)
      .send({ assetTag: "M13-PLANT-01", name: "North treatment outlet", category: "treatment_plant", criticality: "high" });
    expect(asset.status).toBe(201);

    const standards = base + "/water-quality/standards";
    const published = await request(app).post(standards).set("Authorization", `Bearer ${ownerToken}`).send({
      parameter: "ph", sourceType: "treated_water", unit: "pH", minValue: 6.5, maxValue: 8.5,
      criticalMinValue: 6, criticalMaxValue: 9, effectiveFrom: "2026-01-01T00:00:00.000Z"
    });
    expect(published.status).toBe(201);
    expect(published.body.data.standard.version).toBe(1);
    const duplicateActive = await request(app).post(standards).set("Authorization", `Bearer ${ownerToken}`).send({
      parameter: "ph", sourceType: "treated_water", unit: "pH", minValue: 6.5, maxValue: 8.5,
      effectiveFrom: "2026-01-01T00:00:00.000Z"
    });
    expect(duplicateActive.status).toBe(409);

    const sample = await request(app).post(base + "/water-quality/samples").set("Authorization", `Bearer ${ownerToken}`).send({
      sampleNumber: "M13-WQ-001", assetId: asset.body.data.asset._id, sampledAt: "2026-06-01T08:00:00.000Z",
      sourceType: "treated_water", collectionPoint: "North plant outlet", laboratory: "Utility laboratory"
    });
    expect(sample.status).toBe(201);
    const results = await request(app).post(base + `/water-quality/samples/${sample.body.data.sample._id}/results`)
      .set("Authorization", `Bearer ${ownerToken}`).send({ testedAt: "2026-06-02T08:00:00.000Z", ph: 6.2 });
    expect(results.status).toBe(200);
    expect(results.body.data.sample.outcome).toBe("attention");

    const retired = await request(app).post(standards + `/${published.body.data.standard._id}/retire`).set("Authorization", `Bearer ${ownerToken}`).send({});
    expect(retired.status).toBe(200);
    expect(retired.body.data.standard.status).toBe("retired");

    const cases = base + "/water-quality/excursions";
    const opened = await request(app).post(cases).set("Authorization", `Bearer ${ownerToken}`).send({
      sampleId: sample.body.data.sample._id, caseNumber: "M13-WQX-001",
      summary: "Treated water pH is below the effective utility reference range and needs investigation.",
      containmentAction: "Collect a confirmatory sample and review the treatment process log.",
      rootCauseCategory: "treatment_process", accountableOwnerId: ownerId,
      dueAt: "2027-01-15T00:00:00.000Z", evidenceReferences: ["vault://quality/m13/sample-001"]
    });
    expect(opened.status).toBe(201);
    expect(opened.body.data.excursion.severity).toBe("high");
    expect(opened.body.data.excursion.assessmentSnapshot.measurements[0]).toMatchObject({
      parameter: "ph", value: 6.2, standardVersion: 1, classification: "attention"
    });
    expect(opened.body.data.excursion.assessmentSnapshot.assetTag).toBe("M13-PLANT-01");

    const outsiderStandards = await request(app).get(standards).set("Authorization", `Bearer ${outsiderToken}`);
    const outsiderCases = await request(app).get(cases).set("Authorization", `Bearer ${outsiderToken}`);
    expect(outsiderStandards.status).toBe(404);
    expect(outsiderCases.status).toBe(404);

    const selfReview = await request(app).post(cases + `/${opened.body.data.excursion._id}/decision`)
      .set("Authorization", `Bearer ${ownerToken}`).send({ decision: "effective", note: "Owner cannot independently verify this corrective action." });
    expect(selfReview.status).toBe(403);
    const verified = await request(app).post(cases + `/${opened.body.data.excursion._id}/decision`)
      .set("Authorization", `Bearer ${reviewerToken}`).send({ decision: "effective", note: "Independent review confirms corrective evidence and an effective disposition." });
    expect(verified.status).toBe(200);
    expect(verified.body.data.excursion.status).toBe("resolved");
    expect(verified.body.data.excursion.reviewOutcome).toBe("effective");
    expect(await WaterQualityExcursionEvent.countDocuments({ organization: organizationId, excursion: opened.body.data.excursion._id })).toBe(2);
  });



});
