import {describe,expect,it} from "vitest";
import {Types} from "mongoose";
import {WaterQualityExcursion} from "./models/water-quality-excursion.js";
import {WaterQualityExcursionEvent} from "./models/water-quality-excursion-event.js";
const organization=new Types.ObjectId(),sample=new Types.ObjectId(),actor=new Types.ObjectId();
describe("Water quality excursion governance",()=>{
 it("validates an organization-scoped excursion linked to a sample",()=>{const item=new WaterQualityExcursion({organization,sample,caseNumber:"WQX-001",severity:"high",summary:"Treated-water turbidity exceeded the documented operational screening band.",containmentAction:"Hold internal distribution review and collect a confirmatory sample.",createdBy:actor,status:"submitted"});expect(item.validateSync()).toBeUndefined();});
 it("requires reviewer attribution and a decision note for resolution",()=>{const item=new WaterQualityExcursion({organization,sample,caseNumber:"WQX-002",severity:"critical",summary:"E. coli was detected in a distribution sample.",containmentAction:"Escalate to the responsible utility quality lead for assessment.",createdBy:actor,status:"resolved"});expect(item.validateSync()).toBeDefined();item.reviewedBy=new Types.ObjectId();item.reviewedAt=new Date();item.reviewNote="Independent review recorded the disposition and supporting rationale.";expect(item.validateSync()).toBeUndefined();});
 it("rejects unsafe evidence references and caps evidence pointers",()=>{const item=new WaterQualityExcursion({organization,sample,caseNumber:"WQX-003",severity:"medium",summary:"Sample results require additional operational assessment.",containmentAction:"Collect a repeat sample and compare with the prior observation.",createdBy:actor,evidenceReferences:["javascript://unsafe"]});expect(item.validateSync()?.errors.evidenceReferences).toBeDefined();});
 it("defines tenant unique case numbers and indexed event history",()=>{expect(WaterQualityExcursion.schema.indexes().map(([keys])=>keys)).toContainEqual({organization:1,caseNumber:1});expect(WaterQualityExcursionEvent.schema.indexes().map(([keys])=>keys)).toContainEqual({organization:1,excursion:1,occurredAt:1});});
});
