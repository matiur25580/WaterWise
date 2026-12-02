import mongoose,{Schema,Types} from "mongoose";
export const waterLossActionCategories=["leak_repair","meter_accuracy","unauthorized_consumption","pressure_management","data_quality","other"] as const;
export const waterLossActionPriorities=["low","medium","high","critical"] as const;
export const waterLossActionStatuses=["open","in_progress","ready_for_verification","verified","cancelled"] as const;
export interface WaterLossActionDocument extends mongoose.Document {
 organization:Types.ObjectId;report:Types.ObjectId;actionNumber:string;title:string;description:string;
 category:typeof waterLossActionCategories[number];priority:typeof waterLossActionPriorities[number];
 status:typeof waterLossActionStatuses[number];dueAt:Date;assignedMembership?:Types.ObjectId;
 createdBy:Types.ObjectId;resolutionSummary?:string;verifiedBy?:Types.ObjectId;
 verificationOutcome?:"effective"|"ineffective"|"insufficient_evidence";verificationNote?:string;verifiedAt?:Date;
}
const schema=new Schema<WaterLossActionDocument>({
 organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 report:{type:Schema.Types.ObjectId,ref:"WaterBalanceReport",required:true},
 actionNumber:{type:String,required:true,trim:true,uppercase:true,maxlength:40},
 title:{type:String,required:true,trim:true,minlength:3,maxlength:160},
 description:{type:String,required:true,trim:true,minlength:10,maxlength:2000},
 category:{type:String,enum:waterLossActionCategories,required:true},
 priority:{type:String,enum:waterLossActionPriorities,required:true},
 status:{type:String,enum:waterLossActionStatuses,default:"open",required:true},
 dueAt:{type:Date,required:true},assignedMembership:{type:Schema.Types.ObjectId,ref:"Membership"},
 createdBy:{type:Schema.Types.ObjectId,ref:"User",required:true},
 resolutionSummary:{type:String,trim:true,maxlength:2000},verifiedBy:{type:Schema.Types.ObjectId,ref:"User"},
 verificationOutcome:{type:String,enum:["effective","ineffective","insufficient_evidence"]},
 verificationNote:{type:String,trim:true,maxlength:2000},verifiedAt:{type:Date}
},{timestamps:true});
schema.index({organization:1,actionNumber:1},{unique:true});
schema.index({organization:1,status:1,dueAt:1});
schema.index({organization:1,report:1,createdAt:-1});
export const WaterLossAction=mongoose.models.WaterLossAction as mongoose.Model<WaterLossActionDocument>||mongoose.model<WaterLossActionDocument>("WaterLossAction",schema);
