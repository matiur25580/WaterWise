import type {WaterQualitySampleDocument} from "./models/water-quality-sample.js";
import type {WaterQualityStandardDocument} from "./models/water-quality-standard.js";
export type QualityClassification="within_reference"|"attention"|"outside_reference";
export interface QualityMeasurementSnapshot {parameter:string;value:number;unit:string;standardId:string;standardVersion:number;minValue:number;maxValue:number;criticalMinValue?:number;criticalMaxValue?:number;classification:QualityClassification;}
const parameterValues=[
 {parameter:"ph",valueKey:"ph",unit:"pH"},
 {parameter:"turbidity_ntu",valueKey:"turbidityNtu",unit:"NTU"},
 {parameter:"free_chlorine_mg_l",valueKey:"freeChlorineMgL",unit:"mg/L"},
 {parameter:"ecoli_cfu_100ml",valueKey:"ecoliCfu100ml",unit:"CFU/100mL"}
] as const;
export function assessQualitySample(sample:Pick<WaterQualitySampleDocument,"sourceType"|"testedAt"|"ph"|"turbidityNtu"|"freeChlorineMgL"|"ecoliCfu100ml">,standards:WaterQualityStandardDocument[]){
 if(!sample.testedAt)throw new Error("Sample test timestamp is required for standards assessment.");
 const measurements:QualityMeasurementSnapshot[]=[];
 for(const item of parameterValues){
  const value=sample[item.valueKey];if(value===undefined||value===null)continue;
  const standard=standards.filter(s=>s.parameter===item.parameter&&s.sourceType===sample.sourceType&&s.status==="active"&&s.effectiveFrom<=sample.testedAt!&&(!s.effectiveTo||s.effectiveTo>=sample.testedAt!)).sort((a,b)=>b.version-a.version)[0];
  if(!standard)throw new Error("No effective quality standard for "+item.parameter+" ("+sample.sourceType+").");
  const outside=value<standard.minValue||value>standard.maxValue;
  const critical=(standard.criticalMinValue!==undefined&&value<standard.criticalMinValue)||(standard.criticalMaxValue!==undefined&&value>standard.criticalMaxValue);
  measurements.push({parameter:item.parameter,value,unit:standard.unit||item.unit,standardId:standard._id.toString(),standardVersion:standard.version,minValue:standard.minValue,maxValue:standard.maxValue,criticalMinValue:standard.criticalMinValue,criticalMaxValue:standard.criticalMaxValue,classification:!outside?"within_reference":critical?"outside_reference":"attention"});
 }
 if(!measurements.length)throw new Error("Sample has no measured quality parameters.");
 return {measurements,classification:measurements.some(m=>m.classification==="outside_reference")?"outside_reference" as const:measurements.some(m=>m.classification==="attention")?"attention" as const:"within_reference" as const,severity:measurements.some(m=>m.classification==="outside_reference")?"critical" as const:"high" as const};
}
