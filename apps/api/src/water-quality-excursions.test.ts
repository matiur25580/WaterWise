import {describe,expect,it} from "vitest";
import {Types} from "mongoose";
import {WaterQualityExcursion} from "./models/water-quality-excursion.js";
import {WaterQualityExcursionEvent} from "./models/water-quality-excursion-event.js";
import {WaterQualityStandard} from "./models/water-quality-standard.js";
const organization=new Types.ObjectId(),sample=new Types.ObjectId(),actor=new Types.ObjectId(),standard=new Types.ObjectId();
const snapshot={sampleNumber:"WQ-100",sampledAt:new Date("2026-01-01T00:00:00Z"),testedAt:new Date("2026-01-01T01:00:00Z"),sourceType:"treated_water",assetId:new Types.ObjectId(),assetTag:"PLANT-01",serviceZoneId:new Types.ObjectId(),serviceZoneCode:"NORTH",classification:"attention" as const,measurements:[{parameter:"ph",value:6.2,unit:"pH",standardId:standard,standardVersion:1,minValue:6.5,maxValue:8.5,criticalMinValue:6,criticalMaxValue:9,classification:"attention" as const}]};
const base={organization,sample,caseNumber:"WQX-001",severity:"high" as const,summary:"Treated-water pH requires investigation against the active standard.",containmentAction:"Collect a confirmatory sample and review the treatment process.",rootCauseCategory:"treatment_process" as const,accountableOwner:actor,dueAt:new Date(Date.now()+86400000),assessmentSnapshot:snapshot,createdBy:actor,status:"submitted" as const};
describe("Water quality excursion governance",()=>{
 it("requires a tenant-linked immutable standards assessment and accountable owner",()=>{const item=new WaterQualityExcursion(base);expect(item.validateSync()).toBeUndefined();expect((WaterQualityExcursion.schema.indexes() as Array<[Record<string,number>,unknown]>).some(([keys])=>JSON.stringify(keys)===JSON.stringify({organization:1,accountableOwner:1,status:1,dueAt:1}))).toBe(true);});
 it("requires reviewer attribution and a decision note for resolution",async()=>{const item=new WaterQualityExcursion({...base,caseNumber:"WQX-002",severity:"critical",status:"resolved"});await expect(item.validate()).rejects.toThrow("Resolved excursions require independent reviewer attribution and a note.");item.reviewedBy=new Types.ObjectId();item.reviewedAt=new Date();item.reviewNote="Independent review recorded the disposition and supporting rationale.";item.reviewOutcome="effective";expect(item.validateSync()).toBeFalsy();});
 it("rejects unsafe evidence references",()=>{const item=new WaterQualityExcursion({...base,caseNumber:"WQX-003",evidenceReferences:["javascript://unsafe"]});expect(item.validateSync()?.errors.evidenceReferences).toBeDefined();});
 it("keeps a tenant-indexed event history",()=>{expect((WaterQualityExcursionEvent.schema.indexes() as Array<[Record<string,number>,unknown]>).some(([keys])=>JSON.stringify(keys)===JSON.stringify({organization:1,excursion:1,occurredAt:1}))).toBe(true);});
});
describe("Versioned water quality standard schema",()=>{
 it("rejects inverted reference ranges",()=>{const item=new WaterQualityStandard({organization,parameter:"ph",sourceType:"treated_water",version:1,unit:"pH",minValue:9,maxValue:6,effectiveFrom:new Date(),createdBy:actor});expect(item.validateSync()?.errors.maxValue).toBeDefined();});
 it("indexes versions by tenant, parameter and source",()=>{expect((WaterQualityStandard.schema.indexes() as Array<[Record<string,number>,unknown]>).some(([keys])=>JSON.stringify(keys)===JSON.stringify({organization:1,parameter:1,sourceType:1,version:1}))).toBe(true);});
});
