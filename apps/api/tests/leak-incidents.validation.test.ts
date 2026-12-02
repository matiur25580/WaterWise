import {describe,expect,it} from "vitest";
import {Types} from "mongoose";
import {LeakIncident} from "../src/models/leak-incident.js";
import {LeakIncidentEvent} from "../src/models/leak-incident-event.js";
const organization=new Types.ObjectId(),asset=new Types.ObjectId(),actor=new Types.ObjectId(),incident=new Types.ObjectId();
describe("WaterWise leak incident schemas",()=>{
 it("accepts tenant-scoped leak reports with source, severity and asset",()=>{
  const item=new LeakIncident({organization,incidentNumber:"LEAK-001",asset,incidentType:"visible_leak",source:"field_observation",severity:"high",title:"Main line leak",description:"Water observed escaping near the valve chamber",reportedAt:new Date(),reportedBy:actor});
  expect(item.validateSync()).toBeUndefined();
 });
 it("rejects unsupported status and negative water-loss estimates",()=>{
  const item=new LeakIncident({organization,incidentNumber:"LEAK-002",asset,incidentType:"other",source:"inspection",severity:"low",title:"Other issue",description:"An operational issue was observed",reportedAt:new Date(),reportedBy:actor,status:"unknown",estimatedLossM3:-1});
  expect(item.validateSync()).toBeDefined();
 });
 it("requires actor-attributed immutable incident events",()=>{
  const good=new LeakIncidentEvent({organization,incident,actor,toStatus:"triaged",eventType:"status_changed",occurredAt:new Date()});
  const bad=new LeakIncidentEvent({organization,incident,toStatus:"unknown",eventType:"deleted",occurredAt:new Date()});
  expect(good.validateSync()).toBeUndefined();expect(bad.validateSync()).toBeDefined();
 });
 it("defines tenant indexes for unique references, response queues and event history",()=>{
  expect(LeakIncident.schema.indexes().map(([keys])=>keys)).toContainEqual({organization:1,incidentNumber:1});
  expect(LeakIncident.schema.indexes().map(([keys])=>keys)).toContainEqual({organization:1,status:1,severity:1,reportedAt:-1});
  expect(LeakIncidentEvent.schema.indexes().map(([keys])=>keys)).toContainEqual({organization:1,incident:1,occurredAt:1});
 });
});
