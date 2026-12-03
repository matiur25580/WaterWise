import mongoose,{Schema,Types} from "mongoose";
export const waterQualityExcursionStatuses=["submitted","rework_required","resolved","closed"] as const;
export const qualityRootCauseCategories=["source_contamination","treatment_process","distribution_network","sampling_or_laboratory","equipment_failure","operational_deviation","unknown"] as const;
export interface QualityMeasurementSnapshot {parameter:string;value:number;unit:string;standardId:Types.ObjectId;standardVersion:number;minValue:number;maxValue:number;criticalMinValue?:number;criticalMaxValue?:number;classification:"within_reference"|"attention"|"outside_reference";}
export interface QualityAssessmentSnapshot {sampleNumber:string;sampledAt:Date;testedAt:Date;sourceType:string;assetId:Types.ObjectId;assetTag:string;serviceZoneId?:Types.ObjectId;serviceZoneCode?:string;classification:"within_reference"|"attention"|"outside_reference";measurements:QualityMeasurementSnapshot[];}
export interface WaterQualityExcursionDocument extends mongoose.Document {
 organization:Types.ObjectId;sample:Types.ObjectId;caseNumber:string;severity:"low"|"medium"|"high"|"critical";
 summary:string;containmentAction:string;rootCauseCategory:typeof qualityRootCauseCategories[number];accountableOwner:Types.ObjectId;dueAt:Date;
 assessmentSnapshot:QualityAssessmentSnapshot;status:typeof waterQualityExcursionStatuses[number];createdBy:Types.ObjectId;
 reviewedBy?:Types.ObjectId;reviewedAt?:Date;reviewNote?:string;reviewOutcome?:"effective"|"ineffective"|"more_evidence_required";evidenceReferences:string[];resubmissionCount:number;
}
const measurementSchema=new Schema<QualityMeasurementSnapshot>({
 parameter:{type:String,required:true,immutable:true},value:{type:Number,required:true,immutable:true},unit:{type:String,required:true,immutable:true},
 standardId:{type:Schema.Types.ObjectId,ref:"WaterQualityStandard",required:true,immutable:true},standardVersion:{type:Number,required:true,immutable:true},
 minValue:{type:Number,required:true,immutable:true},maxValue:{type:Number,required:true,immutable:true},criticalMinValue:{type:Number,immutable:true},criticalMaxValue:{type:Number,immutable:true},
 classification:{type:String,enum:["within_reference","attention","outside_reference"],required:true,immutable:true}
},{_id:false});
const snapshotSchema=new Schema<QualityAssessmentSnapshot>({
 sampleNumber:{type:String,required:true,immutable:true},sampledAt:{type:Date,required:true,immutable:true},testedAt:{type:Date,required:true,immutable:true},
 sourceType:{type:String,required:true,immutable:true},assetId:{type:Schema.Types.ObjectId,required:true,immutable:true},assetTag:{type:String,required:true,immutable:true},
 serviceZoneId:{type:Schema.Types.ObjectId,immutable:true},serviceZoneCode:{type:String,immutable:true},
 classification:{type:String,enum:["within_reference","attention","outside_reference"],required:true,immutable:true},
 measurements:{type:[measurementSchema],required:true,immutable:true}
},{_id:false});
const schema=new Schema<WaterQualityExcursionDocument>({
 organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,immutable:true},sample:{type:Schema.Types.ObjectId,ref:"WaterQualitySample",required:true,immutable:true},
 caseNumber:{type:String,required:true,trim:true,uppercase:true,maxlength:40,immutable:true},severity:{type:String,enum:["low","medium","high","critical"],required:true,immutable:true},
 summary:{type:String,required:true,trim:true,minlength:10,maxlength:2000},containmentAction:{type:String,required:true,trim:true,minlength:10,maxlength:2000},
 rootCauseCategory:{type:String,enum:qualityRootCauseCategories,required:true},accountableOwner:{type:Schema.Types.ObjectId,ref:"User",required:true},dueAt:{type:Date,required:true},
 assessmentSnapshot:{type:snapshotSchema,required:true,immutable:true},
 status:{type:String,enum:waterQualityExcursionStatuses,default:"submitted",required:true},createdBy:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
 reviewedBy:{type:Schema.Types.ObjectId,ref:"User"},reviewedAt:Date,reviewNote:{type:String,trim:true,maxlength:2000},reviewOutcome:{type:String,enum:["effective","ineffective","more_evidence_required"]},
 evidenceReferences:{type:[String],default:[],validate:{validator:(v:string[])=>v.length<=10&&v.every(x=>/^(vault|s3|gs):\/\/[A-Za-z0-9._/-]{1,500}$/.test(x)),message:"Evidence references must be safe vault://, s3:// or gs:// pointers."}},
 resubmissionCount:{type:Number,default:0,min:0,max:20,required:true}
},{timestamps:true,versionKey:false});
schema.index({organization:1,caseNumber:1},{unique:true});schema.index({organization:1,status:1,createdAt:-1});schema.index({organization:1,sample:1,createdAt:-1});schema.index({organization:1,accountableOwner:1,status:1,dueAt:1});
schema.pre("validate",function(){if(this.status==="resolved"&&(!this.reviewedBy||!this.reviewedAt||!this.reviewNote||this.reviewOutcome!=="effective"))this.invalidate("reviewedAt","Resolved excursions require an effective outcome, independent reviewer attribution and a note.");});
export const WaterQualityExcursion=mongoose.models.WaterQualityExcursion as mongoose.Model<WaterQualityExcursionDocument>||mongoose.model<WaterQualityExcursionDocument>("WaterQualityExcursion",schema);
