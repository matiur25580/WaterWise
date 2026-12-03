import {describe,expect,it} from "vitest";
import {WaterQualityFollowUp} from "./water-quality-follow-up.js";
const org="507f1f77bcf86cd799439011",excursion="507f1f77bcf86cd799439012",sample="507f1f77bcf86cd799439013",user="507f1f77bcf86cd799439014";
const base={organization:org,excursion,sample,submittedBy:user,observationWindowStart:new Date("2027-01-01T00:00:00Z"),observationWindowEnd:new Date("2027-01-02T00:00:00Z"),summary:"Follow-up sampling was completed after the corrective response and results are available for independent review.",evidenceReferences:["vault://quality/follow-up-001"]};
describe("Water-quality follow-up schema",()=>{
 it("accepts a submitted follow-up with a bounded observation window",async()=>{await expect(new WaterQualityFollowUp(base).validate()).resolves.toBeUndefined();});
 it("rejects an inverted observation window",async()=>{await expect(new WaterQualityFollowUp({...base,observationWindowEnd:new Date("2026-12-31T00:00:00Z")}).validate()).rejects.toThrow();});
 it("requires independent reviewer metadata before acceptance",async()=>{await expect(new WaterQualityFollowUp({...base,status:"accepted"}).validate()).rejects.toThrow();});
 it("prevents reuse of a sample and indexes by tenant and excursion",()=>{const indexes=WaterQualityFollowUp.schema.indexes();expect(indexes.some(([keys,opts]:any)=>keys.organization===1&&keys.sample===1&&opts.unique===true)).toBe(true);expect(indexes.some(([keys]:any)=>keys.organization===1&&keys.excursion===1)).toBe(true);});
});
