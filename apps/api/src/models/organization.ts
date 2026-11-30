import mongoose, { Schema } from "mongoose";

export interface OrganizationDocument extends mongoose.Document {
  name: string;
  slug: string;
  status: "active" | "suspended";
}

const organizationSchema = new Schema<OrganizationDocument>({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, lowercase: true, trim: true, maxlength: 80, unique: true },
  status: { type: String, enum: ["active", "suspended"], default: "active", required: true }
}, { timestamps: true });

organizationSchema.index({ slug: 1 }, { unique: true });
export const Organization = mongoose.models.Organization as mongoose.Model<OrganizationDocument> || mongoose.model<OrganizationDocument>("Organization", organizationSchema);
