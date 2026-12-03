import mongoose,{Schema,Types} from "mongoose";
export const waterQualityExcursionStatuses=["submitted","rework_required","resolved","closed"] as const;
export interface WaterQualityExcursionDocument extends mongoose.Document {organization:Types.ObjectId;sample:Types.ObjectId;caseNumber:string;severity:"low"|"medium"|"high"|"critical";summary:string;containmentAction:string;status:typeof waterQualityExcursionStatuses[number];createdBy:Types.ObjectId;reviewedBy?:Types.ObjectId;reviewedAt?:Date;reviewNote?:string;evidenceReferences:string[];resubmissionCount:number;}
const schema=new Schema<WaterQualityExcursionDocument>({
 organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,immutable:true},sample:{type:Schema.Types.ObjectId,ref:"WaterQualitySample",required:true,immutable:true},
 caseNumber:{type:String,required:true,trim:true,uppercase:true,maxlength:40,immutable:true},severity:{type:String,enum:["low","medium","high","critical"],required:true},
 summary:{type:String,required:true,trim:true,minlength:10,maxlength:2000},containmentAction:{type:String,required:true,trim:true,minlength:10,maxlength:2000},
 status:{type:String,enum:waterQualityExcursionStatuses,default:"submitted",required:true},createdBy:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
 reviewedBy:{type:Schema.Types.ObjectId,ref:"User"},reviewedAt:Date,reviewNote:{type:String,trim:true,maxlength:2000},
 evidenceReferences:{type:[String],default:[],validate:{validator:(v:string[])=>v.length<=10&&v.every(x=>/^(vault|s3|gs):\/\/[A-Za-z0-9._/-]{1,500}$/.test(x)),message:"Evidence references must be safe vault://, s3:// or gs:// pointers."}},
 resubmissionCount:{type:Number,default:0,min:0,max:20,required:true}
},{timestamps:true,versionKey:false});
schema.index({organization:1,caseNumber:1},{unique:true});schema.index({organization:1,status:1,createdAt:-1});schema.index({organization:1,sample:1,createdAt:-1});
schema.pre("validate",function(){if(this.status==="resolved"&&(!this.reviewedBy||!this.reviewedAt||!this.reviewNote))this.invalidate("reviewedAt","Resolved excursions require independent reviewer attribution and a note.");});
export const WaterQualityExcursion=mongoose.models.WaterQualityExcursion as mongoose.Model<WaterQualityExcursionDocument>||mongoose.model<WaterQualityExcursionDocument>("WaterQualityExcursion",schema);
