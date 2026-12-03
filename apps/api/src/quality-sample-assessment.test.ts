import {describe,expect,it} from "vitest";
import {Types} from "mongoose";
import {assessQualitySample} from "./quality-sample-assessment.js";
import {WaterQualityStandard} from "./models/water-quality-standard.js";
const at=new Date("2026-05-01T00:00:00Z"),organization=new Types.ObjectId(),actor=new Types.ObjectId();
function standard(overrides:Record<string,unknown>={}){return new WaterQualityStandard({organization,parameter:"ph",sourceType:"treated_water",version:1,unit:"pH",minValue:6.5,maxValue:8.5,criticalMinValue:6,criticalMaxValue:9,effectiveFrom:new Date("2026-01-01T00:00:00Z"),createdBy:actor,...overrides});}
const sample={sourceType:"treated_water" as const,testedAt:at,ph:6.2,turbidityNtu:undefined,freeChlorineMgL:undefined,ecoliCfu100ml:undefined};
describe("Deterministic standards-based water quality assessment",()=>{
 it("classifies a non-critical breach as attention",()=>{const result=assessQualitySample(sample,[standard()]);expect(result.classification).toBe("attention");expect(result.severity).toBe("high");expect(result.measurements[0].standardVersion).toBe(1);});
 it("classifies a critical breach as outside reference",()=>{const result=assessQualitySample({...sample,ph:5.5},[standard()]);expect(result.classification).toBe("outside_reference");expect(result.severity).toBe("critical");});
 it("ignores standards outside their effective date",()=>{expect(()=>assessQualitySample(sample,[standard({effectiveFrom:new Date("2027-01-01T00:00:00Z")})])).toThrow("No effective quality standard");});
 it("selects the latest effective version",()=>{const result=assessQualitySample({...sample,ph:7},[standard(),standard({version:2,minValue:6.8,effectiveFrom:new Date("2026-04-01T00:00:00Z")})]);expect(result.measurements[0].standardVersion).toBe(2);});
 it("retains a retired standard for samples tested during its effective period",()=>{const retired=standard({status:"retired",effectiveTo:new Date("2026-06-01T00:00:00Z"),retiredAt:new Date("2026-06-01T00:00:00Z"),retiredBy:actor});const result=assessQualitySample(sample,[retired]);expect(result.measurements[0].standardVersion).toBe(1);});
});
