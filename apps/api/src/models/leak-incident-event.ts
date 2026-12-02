import mongoose,{Schema,Types} from "mongoose";
import {leakIncidentStatuses} from "./leak-incident.js";
export interface LeakIncidentEventDocument extends mongoose.Document {organization:Types.ObjectId;incident:Types.ObjectId;actor:Types.ObjectId;fromStatus?:string;toStatus:string;eventType:"reported"|"assigned"|"status_changed"|"work_order_linked";message?:string;occurredAt:Date;}
const schema=new Schema<LeakIncidentEventDocument>({organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},incident:{type:Schema.Types.ObjectId,ref:"LeakIncident",required:true},actor:{type:Schema.Types.ObjectId,ref:"User",required:true},fromStatus:{type:String},toStatus:{type:String,enum:leakIncidentStatuses,required:true},eventType:{type:String,enum:["reported","assigned","status_changed","work_order_linked"],required:true},message:{type:String,trim:true,maxlength:3000},occurredAt:{type:Date,required:true}},{timestamps:true});
schema.index({organization:1,incident:1,occurredAt:1});
export const LeakIncidentEvent=mongoose.models.LeakIncidentEvent as mongoose.Model<LeakIncidentEventDocument>||mongoose.model<LeakIncidentEventDocument>("LeakIncidentEvent",schema);
