import mongoose,{Schema,Types} from "mongoose";
export interface WaterLossActionEventDocument {
 _id?:Types.ObjectId;organization:Types.ObjectId;action:Types.ObjectId;actor:Types.ObjectId;
 eventType:"created"|"status_changed"|"verified";fromStatus?:string;toStatus:string;message:string;occurredAt:Date;
}
const schema=new Schema<WaterLossActionEventDocument>({
 organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 action:{type:Schema.Types.ObjectId,ref:"WaterLossAction",required:true},
 actor:{type:Schema.Types.ObjectId,ref:"User",required:true},
 eventType:{type:String,enum:["created","status_changed","verified"],required:true},
 fromStatus:{type:String},toStatus:{type:String,required:true},message:{type:String,trim:true,minlength:1,maxlength:2000,required:true},occurredAt:{type:Date,required:true}
},{timestamps:true});
schema.index({organization:1,action:1,occurredAt:1});
export const WaterLossActionEvent=mongoose.models.WaterLossActionEvent as mongoose.Model<WaterLossActionEventDocument>||mongoose.model<WaterLossActionEventDocument>("WaterLossActionEvent",schema);
