import mongoose,{Schema,Types} from "mongoose";
export interface ServiceInterruptionEventDocument extends mongoose.Document {
 organization:Types.ObjectId;interruption:Types.ObjectId;actor:Types.ObjectId;action:"planned"|"activated"|"restored"|"cancelled";fromStatus?:string;toStatus:string;note:string;occurredAt:Date;
}
const schema=new Schema<ServiceInterruptionEventDocument>({
 organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,immutable:true},
 interruption:{type:Schema.Types.ObjectId,ref:"ServiceInterruption",required:true,immutable:true},
 actor:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
 action:{type:String,enum:["planned","activated","restored","cancelled"],required:true,immutable:true},
 fromStatus:{type:String,immutable:true},toStatus:{type:String,required:true,immutable:true},
 note:{type:String,required:true,trim:true,maxlength:1000,immutable:true},occurredAt:{type:Date,required:true,default:Date.now,immutable:true}
},{timestamps:true,versionKey:false});
schema.index({organization:1,interruption:1,occurredAt:1});
for(const op of ["findOneAndUpdate","updateOne","updateMany","deleteOne","deleteMany","findOneAndDelete","replaceOne"] as const)schema.pre(op,function(){throw new Error("Service interruption events are append-only");});
export const ServiceInterruptionEvent=mongoose.models.ServiceInterruptionEvent as mongoose.Model<ServiceInterruptionEventDocument>||mongoose.model<ServiceInterruptionEventDocument>("ServiceInterruptionEvent",schema);
