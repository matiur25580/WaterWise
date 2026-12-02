import mongoose,{Schema,Types} from "mongoose";
export const interruptionStatuses=["planned","active","restored","cancelled"] as const;
export const interruptionTypes=["planned","emergency"] as const;
export const interruptionSeverities=["low","medium","high","critical"] as const;
export interface ServiceInterruptionDocument extends mongoose.Document {
 organization:Types.ObjectId;reference:string;title:string;description:string;type:typeof interruptionTypes[number];severity:typeof interruptionSeverities[number];
 zones:Types.ObjectId[];plannedStartAt:Date;expectedRestoreAt:Date;actualStartAt?:Date;actualRestoreAt?:Date;estimatedAffectedConnections:number;
 status:typeof interruptionStatuses[number];createdBy:Types.ObjectId;cancelledBy?:Types.ObjectId;cancelledAt?:Date;cancellationReason?:string;
}
const schema=new Schema<ServiceInterruptionDocument>({
 organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,immutable:true,index:true},
 reference:{type:String,required:true,trim:true,uppercase:true,maxlength:50,immutable:true},
 title:{type:String,required:true,trim:true,maxlength:160},description:{type:String,required:true,trim:true,maxlength:3000},
 type:{type:String,enum:interruptionTypes,required:true,immutable:true},severity:{type:String,enum:interruptionSeverities,required:true},
 zones:[{type:Schema.Types.ObjectId,ref:"ServiceZone",required:true}],
 plannedStartAt:{type:Date,required:true,immutable:true},expectedRestoreAt:{type:Date,required:true},
 actualStartAt:Date,actualRestoreAt:Date,estimatedAffectedConnections:{type:Number,required:true,min:0,max:100000000,default:0},
 status:{type:String,enum:interruptionStatuses,default:"planned",required:true},
 createdBy:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
 cancelledBy:{type:Schema.Types.ObjectId,ref:"User"},cancelledAt:Date,cancellationReason:{type:String,trim:true,maxlength:1000}
},{timestamps:true,versionKey:false});
schema.index({organization:1,reference:1},{unique:true});
schema.index({organization:1,status:1,plannedStartAt:1});
schema.index({organization:1,zones:1,status:1,plannedStartAt:1});
schema.pre("validate",function(){if(this.expectedRestoreAt<=this.plannedStartAt)this.invalidate("expectedRestoreAt","Expected restoration must be after planned start.");if(this.status==="active"&&!this.actualStartAt)this.invalidate("actualStartAt","Active interruptions require an actual start timestamp.");if(this.status==="restored"&&(!this.actualStartAt||!this.actualRestoreAt||this.actualRestoreAt<this.actualStartAt))this.invalidate("actualRestoreAt","Restored interruptions require valid actual start and restore timestamps.");if(this.status==="cancelled"&&(!this.cancelledBy||!this.cancelledAt||!this.cancellationReason))this.invalidate("cancelledAt","Cancelled interruptions require an actor, timestamp and reason.");});
export const ServiceInterruption=mongoose.models.ServiceInterruption as mongoose.Model<ServiceInterruptionDocument>||mongoose.model<ServiceInterruptionDocument>("ServiceInterruption",schema);
