import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate.js";
import { requireOrganizationPermission } from "../middleware/organization-access.js";
import { UtilityAsset } from "../models/utility-asset.js";
import { WaterQualitySample } from "../models/water-quality-sample.js";
import { ApiError } from "../utils/api-error.js";

export const waterQualityRouter=Router();
waterQualityRouter.use(authenticate);
const read=requireOrganizationPermission("quality:read"),manage=requireOrganizationPermission("quality:manage");
const createSchema=z.object({sampleNumber:z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9_-]+$/),assetId:z.string().refine(Types.ObjectId.isValid),sampledAt:z.string().datetime(),sourceType:z.enum(["raw_water","treated_water","distribution"]),collectionPoint:z.string().trim().min(2).max(160),laboratory:z.string().trim().max(160).optional(),notes:z.string().trim().max(3000).optional()});
const resultSchema=z.object({testedAt:z.string().datetime(),ph:z.number().min(0).max(14).optional(),turbidityNtu:z.number().min(0).max(10000).optional(),freeChlorineMgL:z.number().min(0).max(100).optional(),ecoliCfu100ml:z.number().int().min(0).max(100000000).optional(),notes:z.string().trim().max(3000).optional()}).superRefine((v,ctx)=>{if(v.ph===undefined&&v.turbidityNtu===undefined&&v.freeChlorineMgL===undefined&&v.ecoliCfu100ml===undefined)ctx.addIssue({code:"custom",message:"At least one test result is required"});});
const listSchema=z.object({page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(20),outcome:z.enum(["within_reference","attention","outside_reference"]).optional(),sourceType:z.enum(["raw_water","treated_water","distribution"]).optional(),assetId:z.string().refine(Types.ObjectId.isValid).optional()});
function assess(v:z.infer<typeof resultSchema>,source:string){
 const checks:boolean[]=[];
 if(v.ph!==undefined)checks.push(v.ph>=6.5&&v.ph<=8.5);
 if(v.turbidityNtu!==undefined)checks.push(v.turbidityNtu<=(source==="raw_water"?5:1));
 if(v.freeChlorineMgL!==undefined)checks.push(v.freeChlorineMgL>=0.2&&v.freeChlorineMgL<=5);
 if(v.ecoliCfu100ml!==undefined)checks.push(v.ecoliCfu100ml===0);
 if(checks.every(Boolean))return "within_reference" as const;
 const severe=(v.ph!==undefined&&(v.ph<6||v.ph>9))||(v.turbidityNtu!==undefined&&v.turbidityNtu>(source==="raw_water"?10:5))||(v.freeChlorineMgL!==undefined&&v.freeChlorineMgL>10)||(v.ecoliCfu100ml!==undefined&&v.ecoliCfu100ml>0);
 return severe?"outside_reference" as const:"attention" as const;
}
waterQualityRouter.get("/:organizationId/water-quality/samples",read,async(req,res,next)=>{try{const q=listSchema.parse(req.query),filter:Record<string,unknown>={organization:req.organizationAccess!.organizationId};if(q.outcome)filter.outcome=q.outcome;if(q.sourceType)filter.sourceType=q.sourceType;if(q.assetId)filter.asset=q.assetId;const [items,total]=await Promise.all([WaterQualitySample.find(filter).populate("asset","assetTag name category").populate("collectedBy","displayName email").sort({sampledAt:-1,_id:-1}).skip((q.page-1)*q.limit).limit(q.limit).lean(),WaterQualitySample.countDocuments(filter)]);res.json({data:{items,page:q.page,limit:q.limit,total,pages:Math.ceil(total/q.limit)}});}catch(e){next(e);}});
waterQualityRouter.post("/:organizationId/water-quality/samples",manage,async(req,res,next)=>{try{const input=createSchema.parse(req.body),asset=await UtilityAsset.findOne({_id:input.assetId,organization:req.organizationAccess!.organizationId,status:{$ne:"retired"}});if(!asset)throw new ApiError(404,"ASSET_NOT_FOUND","Water source asset not found");const sample=await WaterQualitySample.create({organization:req.organizationAccess!.organizationId,asset:asset.id,sampleNumber:input.sampleNumber,sampledAt:new Date(input.sampledAt),sourceType:input.sourceType,collectionPoint:input.collectionPoint,laboratory:input.laboratory,notes:input.notes,collectedBy:req.actor!.userId});res.status(201).json({data:{sample}});}catch(e){if((e as {code?:number}).code===11000)return next(new ApiError(409,"SAMPLE_NUMBER_EXISTS","Sample number already exists in this utility"));next(e);}});
waterQualityRouter.post("/:organizationId/water-quality/samples/:sampleId/results",manage,async(req,res,next)=>{try{const id=req.params.sampleId;if(typeof id!=="string"||!Types.ObjectId.isValid(id))throw new ApiError(404,"SAMPLE_NOT_FOUND","Sample not found");const input=resultSchema.parse(req.body),sample=await WaterQualitySample.findOne({_id:id,organization:req.organizationAccess!.organizationId});if(!sample)throw new ApiError(404,"SAMPLE_NOT_FOUND","Sample not found");if(sample.status!=="collected")throw new ApiError(409,"RESULTS_ALREADY_RECORDED","Submitted sample results are immutable");if(new Date(input.testedAt)<sample.sampledAt)throw new ApiError(400,"INVALID_TEST_TIME","Test time cannot precede sample collection");sample.ph=input.ph;sample.turbidityNtu=input.turbidityNtu;sample.freeChlorineMgL=input.freeChlorineMgL;sample.ecoliCfu100ml=input.ecoliCfu100ml;sample.testedAt=new Date(input.testedAt);sample.outcome=assess(input,sample.sourceType);sample.status="results_recorded";if(input.notes)sample.notes=[sample.notes,input.notes].filter(Boolean).join("\n");await sample.save();res.json({data:{sample}});}catch(e){next(e);}});
