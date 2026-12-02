import mongoose, { Schema, Types } from "mongoose";
export interface MeterReadingDocument extends mongoose.Document {
  organization: Types.ObjectId; meter: Types.ObjectId; readAt: Date; readingM3: number;
  previousReadingM3?: number; consumptionM3?: number; recordedBy: Types.ObjectId; note?: string;
}
const schema=new Schema<MeterReadingDocument>({
  organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
  meter:{type:Schema.Types.ObjectId,ref:"UtilityAsset",required:true},
  readAt:{type:Date,required:true},readingM3:{type:Number,required:true,min:0},
  previousReadingM3:{type:Number,min:0},consumptionM3:{type:Number,min:0},
  recordedBy:{type:Schema.Types.ObjectId,ref:"User",required:true},
  note:{type:String,trim:true,maxlength:1000}
},{timestamps:true});
schema.index({organization:1,meter:1,readAt:1},{unique:true});
schema.index({organization:1,readAt:-1});
schema.index({organization:1,meter:1,readAt:-1});
export const MeterReading=mongoose.models.MeterReading as mongoose.Model<MeterReadingDocument>||mongoose.model<MeterReadingDocument>("MeterReading",schema);
