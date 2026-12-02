import mongoose, { Schema, Types } from "mongoose";

export const sampleStatuses = ["collected", "results_recorded"] as const;
export const sampleOutcomes = ["within_reference", "attention", "outside_reference"] as const;
export interface WaterQualitySampleDocument extends mongoose.Document {
  organization: Types.ObjectId; asset: Types.ObjectId; sampleNumber: string; sampledAt: Date;
  sourceType: "raw_water" | "treated_water" | "distribution"; collectionPoint: string;
  collectedBy: Types.ObjectId; laboratory?: string; testedAt?: Date;
  ph?: number; turbidityNtu?: number; freeChlorineMgL?: number; ecoliCfu100ml?: number;
  outcome?: typeof sampleOutcomes[number]; status: typeof sampleStatuses[number]; notes?: string;
}
const schema = new Schema<WaterQualitySampleDocument>({
  organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
  asset:{type:Schema.Types.ObjectId,ref:"UtilityAsset",required:true},
  sampleNumber:{type:String,required:true,trim:true,uppercase:true,maxlength:40},
  sampledAt:{type:Date,required:true},
  sourceType:{type:String,enum:["raw_water","treated_water","distribution"],required:true},
  collectionPoint:{type:String,required:true,trim:true,maxlength:160},
  collectedBy:{type:Schema.Types.ObjectId,ref:"User",required:true},
  laboratory:{type:String,trim:true,maxlength:160},testedAt:{type:Date},
  ph:{type:Number,min:0,max:14},turbidityNtu:{type:Number,min:0,max:10000},
  freeChlorineMgL:{type:Number,min:0,max:100},ecoliCfu100ml:{type:Number,min:0,max:100000000},
  outcome:{type:String,enum:sampleOutcomes},status:{type:String,enum:sampleStatuses,default:"collected",required:true},
  notes:{type:String,trim:true,maxlength:3000}
},{timestamps:true});
schema.index({organization:1,sampleNumber:1},{unique:true});
schema.index({organization:1,asset:1,sampledAt:-1});
schema.index({organization:1,outcome:1,sampledAt:-1});
export const WaterQualitySample = mongoose.models.WaterQualitySample as mongoose.Model<WaterQualitySampleDocument> || mongoose.model<WaterQualitySampleDocument>("WaterQualitySample",schema);
