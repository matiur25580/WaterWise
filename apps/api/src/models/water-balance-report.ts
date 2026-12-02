import mongoose,{Schema,Types} from "mongoose";
export interface WaterBalanceReportDocument extends mongoose.Document {
 organization:Types.ObjectId;periodStart:Date;periodEnd:Date;systemInputMeters:Types.ObjectId[];authorizedConsumptionMeters:Types.ObjectId[];
 systemInputM3:number;authorizedConsumptionM3:number;nonRevenueWaterM3:number;nonRevenueWaterPercent:number;
 inputReadingCount:number;consumptionReadingCount:number;createdBy:Types.ObjectId;notes?:string;
}
const schema=new Schema<WaterBalanceReportDocument>({
 organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 periodStart:{type:Date,required:true},periodEnd:{type:Date,required:true},
 systemInputMeters:{type:[Schema.Types.ObjectId],ref:"UtilityAsset",required:true},
 authorizedConsumptionMeters:{type:[Schema.Types.ObjectId],ref:"UtilityAsset",required:true},
 systemInputM3:{type:Number,required:true,min:0},authorizedConsumptionM3:{type:Number,required:true,min:0},
 nonRevenueWaterM3:{type:Number,required:true},nonRevenueWaterPercent:{type:Number,required:true,min:0,max:100},
 inputReadingCount:{type:Number,required:true,min:0},consumptionReadingCount:{type:Number,required:true,min:0},
 createdBy:{type:Schema.Types.ObjectId,ref:"User",required:true},notes:{type:String,trim:true,maxlength:2000}
},{timestamps:true});
schema.index({organization:1,periodStart:1,periodEnd:1},{unique:true});
schema.index({organization:1,periodEnd:-1});
export const WaterBalanceReport=mongoose.models.WaterBalanceReport as mongoose.Model<WaterBalanceReportDocument>||mongoose.model<WaterBalanceReportDocument>("WaterBalanceReport",schema);
