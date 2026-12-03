import mongoose,{Schema,Types} from "mongoose";
export const followUpStatuses=["submitted","accepted","rework_required"] as const;
export interface WaterQualityFollowUpDocument extends mongoose.Document {organization:Types.ObjectId;excursion:Types.ObjectId;sample:Types.ObjectId;submittedBy:Types.ObjectId;status:typeof followUpStatuses[number];reviewedBy?:Types.ObjectId;reviewedAt?:Date;reviewNote?:string;observationWindowStart:Date;observationWindowEnd:Date;summary:string;evidenceReferences:string[];}
const schema=new Schema<WaterQualityFollowUpDocument>({
 organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,immutable:true},
 excursion:{type:Schema.Types.ObjectId,ref:"WaterQualityExcursion",required:true,immutable:true},
 sample:{type:Schema.Types.ObjectId,ref:"WaterQualitySample",required:true,immutable:true},
 submittedBy:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
 status:{type:String,enum:followUpStatuses,default:"submitted",required:true},
 reviewedBy:{type:Schema.Types.ObjectId,ref:"User"},reviewedAt:Date,reviewNote:{type:String,trim:true,maxlength:2000},
 observationWindowStart:{type:Date,required:true,immutable:true},observationWindowEnd:{type:Date,required:true,immutable:true},
 summary:{type:String,trim:true,minlength:20,maxlength:2000,required:true,immutable:true},
 evidenceReferences:{type:[String],default:[],immutable:true,validate:{validator:(v:string[])=>v.length<=10&&v.every(x=>/^(vault|s3|gs):\/\/[A-Za-z0-9._/-]{1,500}$/.test(x)),message:"Evidence references must be safe storage pointers."}}
},{timestamps:true,versionKey:false});
schema.index({organization:1,excursion:1,createdAt:-1});
schema.index({organization:1,sample:1},{unique:true});
schema.pre("validate",function(){if(this.observationWindowEnd<=this.observationWindowStart)this.invalidate("observationWindowEnd","Observation window must end after it starts.");if(this.status==="accepted"&&(!this.reviewedBy||!this.reviewedAt||!this.reviewNote))this.invalidate("reviewedAt","Accepted follow-up evidence requires independent reviewer attribution and a note.");});
export const WaterQualityFollowUp=mongoose.models.WaterQualityFollowUp as mongoose.Model<WaterQualityFollowUpDocument>||mongoose.model<WaterQualityFollowUpDocument>("WaterQualityFollowUp",schema);
