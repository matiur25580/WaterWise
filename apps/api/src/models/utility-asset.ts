import mongoose, { Schema, Types } from "mongoose";

export const assetCategories = ["pump", "pipe", "valve", "reservoir", "treatment_plant", "meter", "sensor", "hydrant", "other"] as const;
export const assetStatuses = ["active", "inactive", "maintenance", "retired"] as const;
export const assetCriticalities = ["low", "medium", "high", "critical"] as const;
export interface UtilityAssetDocument extends mongoose.Document {
  organization: Types.ObjectId;
  serviceZone?: Types.ObjectId;
  assetTag: string;
  name: string;
  category: typeof assetCategories[number];
  description?: string;
  serialNumber?: string;
  manufacturer?: string;
  modelName?: string;
  installedAt?: Date;
  criticality: typeof assetCriticalities[number];
  status: typeof assetStatuses[number];
  ownerTeam?: string;
  location?: { type: "Point"; coordinates: [number, number] };
}
const pointSchema = new Schema({ type: { type: String, enum: ["Point"], required: true, default: "Point" }, coordinates: { type: [Number], required: true, validate: { validator: (v: number[]) => v.length === 2 && v.every(Number.isFinite) && v[0] >= -180 && v[0] <= 180 && v[1] >= -90 && v[1] <= 90, message: "Location must contain valid longitude and latitude" } } }, { _id: false });
const assetSchema = new Schema<UtilityAssetDocument>({
  organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  serviceZone: { type: Schema.Types.ObjectId, ref: "ServiceZone" },
  assetTag: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  category: { type: String, enum: assetCategories, required: true },
  description: { type: String, trim: true, maxlength: 3000 },
  serialNumber: { type: String, trim: true, maxlength: 120 },
  manufacturer: { type: String, trim: true, maxlength: 120 },
  modelName: { type: String, trim: true, maxlength: 120 },
  installedAt: { type: Date },
  criticality: { type: String, enum: assetCriticalities, default: "medium", required: true },
  status: { type: String, enum: assetStatuses, default: "active", required: true },
  ownerTeam: { type: String, trim: true, maxlength: 120 },
  location: { type: pointSchema }
}, { timestamps: true });
assetSchema.index({ organization: 1, assetTag: 1 }, { unique: true });
assetSchema.index({ organization: 1, serviceZone: 1, status: 1 });
assetSchema.index({ organization: 1, category: 1, criticality: 1 });
assetSchema.index({ organization: 1, name: 1 });
export const UtilityAsset = mongoose.models.UtilityAsset as mongoose.Model<UtilityAssetDocument> || mongoose.model<UtilityAssetDocument>("UtilityAsset", assetSchema);
