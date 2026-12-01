import mongoose, { Schema, Types } from "mongoose";
export const workOrderTypes=["corrective","preventive","inspection","emergency"] as const;
export const workOrderPriorities=["low","normal","high","urgent"] as const;
export const workOrderStatuses=["open","assigned","in_progress","on_hold","completed","cancelled"] as const;
export interface WorkOrderDocument extends mongoose.Document {
 organization:Types.ObjectId; asset:Types.ObjectId; serviceZone?:Types.ObjectId; workOrderNumber:string;
 title:string; description:string; type:typeof workOrderTypes[number]; priority:typeof workOrderPriorities[number];
 status:typeof workOrderStatuses[number]; requestedBy:Types.ObjectId; assignedMembership?:Types.ObjectId;
 dueAt?:Date; scheduledAt?:Date; completedAt?:Date; completionSummary?:string;
}
const workOrderSchema=new Schema<WorkOrderDocument>({
 organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 asset:{type:Schema.Types.ObjectId,ref:"UtilityAsset",required:true},
 serviceZone:{type:Schema.Types.ObjectId,ref:"ServiceZone"},
 workOrderNumber:{type:String,required:true,trim:true,uppercase:true,maxlength:40},
 title:{type:String,required:true,trim:true,maxlength:160},
 description:{type:String,required:true,trim:true,maxlength:4000},
 type:{type:String,enum:workOrderTypes,required:true},
 priority:{type:String,enum:workOrderPriorities,default:"normal",required:true},
 status:{type:String,enum:workOrderStatuses,default:"open",required:true},
 requestedBy:{type:Schema.Types.ObjectId,ref:"User",required:true},
 assignedMembership:{type:Schema.Types.ObjectId,ref:"Membership"},
 dueAt:{type:Date},scheduledAt:{type:Date},completedAt:{type:Date},completionSummary:{type:String,trim:true,maxlength:3000}
},{timestamps:true});
workOrderSchema.index({organization:1,workOrderNumber:1},{unique:true});
workOrderSchema.index({organization:1,status:1,priority:1,dueAt:1});
workOrderSchema.index({organization:1,asset:1,createdAt:-1});
workOrderSchema.index({organization:1,assignedMembership:1,status:1});
export const WorkOrder=mongoose.models.WorkOrder as mongoose.Model<WorkOrderDocument>||mongoose.model<WorkOrderDocument>("WorkOrder",workOrderSchema);
