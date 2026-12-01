import mongoose, { Schema, Types } from "mongoose";

export const serviceZoneStatuses = ["active", "inactive"] as const;
export interface ServiceZoneDocument extends mongoose.Document {
  organization: Types.ObjectId;
  code: string;
  name: string;
  description?: string;
  areaName?: string;
  status: typeof serviceZoneStatuses[number];
}
const serviceZoneSchema = new Schema<ServiceZoneDocument>({
  organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  code: { type: String, required: true, trim: true, uppercase: true, maxlength: 32 },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 2000 },
  areaName: { type: String, trim: true, maxlength: 160 },
  status: { type: String, enum: serviceZoneStatuses, default: "active", required: true }
}, { timestamps: true });
serviceZoneSchema.index({ organization: 1, code: 1 }, { unique: true });
serviceZoneSchema.index({ organization: 1, status: 1, name: 1 });
export const ServiceZone = mongoose.models.ServiceZone as mongoose.Model<ServiceZoneDocument> || mongoose.model<ServiceZoneDocument>("ServiceZone", serviceZoneSchema);
