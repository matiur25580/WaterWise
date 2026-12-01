import mongoose,{Schema,Types} from "mongoose";
export const workOrderEventTypes=["created","assigned","status_changed","commented","completed"] as const;
export interface WorkOrderEventDocument extends mongoose.Document {
 organization:Types.ObjectId;workOrder:Types.ObjectId;actor:Types.ObjectId;
 eventType:typeof workOrderEventTypes[number];fromStatus?:string;toStatus?:string;message?:string;
}
const eventSchema=new Schema<WorkOrderEventDocument>({
 organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 workOrder:{type:Schema.Types.ObjectId,ref:"WorkOrder",required:true},
 actor:{type:Schema.Types.ObjectId,ref:"User",required:true},
 eventType:{type:String,enum:workOrderEventTypes,required:true},
 fromStatus:{type:String},toStatus:{type:String},message:{type:String,trim:true,maxlength:3000}
},{timestamps:true});
eventSchema.index({organization:1,workOrder:1,createdAt:1});
export const WorkOrderEvent=mongoose.models.WorkOrderEvent as mongoose.Model<WorkOrderEventDocument>||mongoose.model<WorkOrderEventDocument>("WorkOrderEvent",eventSchema);
