import mongoose,{Schema,Types} from "mongoose";
export const qualityParameters=["ph","turbidity_ntu","free_chlorine_mg_l","ecoli_cfu_100ml"] as const;
export const qualitySourceTypes=["raw_water","treated_water","distribution"] as const;
export interface WaterQualityStandardDocument extends mongoose.Document {
 organization:Types.ObjectId;parameter:typeof qualityParameters[number];sourceType:typeof qualitySourceTypes[number];version:number;unit:string;
 minValue:number;maxValue:number;criticalMinValue?:number;criticalMaxValue?:number;
 effectiveFrom:Date;effectiveTo?:Date;status:"active"|"retired";createdBy:Types.ObjectId;retiredBy?:Types.ObjectId;retiredAt?:Date;
}
const schema=new Schema<WaterQualityStandardDocument>({
 organization:{type:Schema.Types.ObjectId,ref:"Organization",required:true,immutable:true},
 parameter:{type:String,enum:qualityParameters,required:true,immutable:true},
 sourceType:{type:String,enum:qualitySourceTypes,required:true,immutable:true},
 version:{type:Number,required:true,min:1,immutable:true},
 unit:{type:String,required:true,trim:true,maxlength:40,immutable:true},
 minValue:{type:Number,required:true,immutable:true},maxValue:{type:Number,required:true,immutable:true},
 criticalMinValue:{type:Number,immutable:true},criticalMaxValue:{type:Number,immutable:true},
 effectiveFrom:{type:Date,required:true,immutable:true},effectiveTo:{type:Date},
 status:{type:String,enum:["active","retired"],default:"active",required:true},
 createdBy:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},
 retiredBy:{type:Schema.Types.ObjectId,ref:"User"},retiredAt:Date
},{timestamps:true,versionKey:false});
schema.index({organization:1,parameter:1,sourceType:1,version:1},{unique:true});
schema.index({organization:1,parameter:1,sourceType:1,status:1,effectiveFrom:-1});
schema.index({organization:1,parameter:1,sourceType:1},{unique:true,partialFilterExpression:{status:"active"}});
schema.pre("validate",function(){
 if(this.maxValue<this.minValue)this.invalidate("maxValue","Maximum reference value must be greater than or equal to minimum.");
 if(this.criticalMinValue!==undefined&&this.criticalMinValue>this.minValue)this.invalidate("criticalMinValue","Critical lower bound must not exceed the reference lower bound.");
 if(this.criticalMaxValue!==undefined&&this.criticalMaxValue<this.maxValue)this.invalidate("criticalMaxValue","Critical upper bound must not be below the reference upper bound.");
 if(this.effectiveTo&&this.effectiveTo<=this.effectiveFrom)this.invalidate("effectiveTo","Effective end must be after effective start.");
 if(this.status==="retired"&&(!this.retiredBy||!this.retiredAt))this.invalidate("retiredAt","Retired standards require actor and timestamp.");
});
export const WaterQualityStandard=mongoose.models.WaterQualityStandard as mongoose.Model<WaterQualityStandardDocument>||mongoose.model<WaterQualityStandardDocument>("WaterQualityStandard",schema);
