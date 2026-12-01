import mongoose, { Schema, Types } from "mongoose";

export const utilityRoles = ["owner", "utility_administrator", "operations_manager", "field_technician", "water_quality_officer", "customer_service_agent", "auditor", "read_only_analyst"] as const;
export type UtilityRole = typeof utilityRoles[number];

export interface MembershipDocument extends mongoose.Document {
  user: Types.ObjectId;
  organization: Types.ObjectId;
  role: UtilityRole;
  status: "active" | "invited" | "suspended";
}

const membershipSchema = new Schema<MembershipDocument>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
  role: { type: String, enum: utilityRoles, required: true },
  status: { type: String, enum: ["active", "invited", "suspended"], default: "active", required: true }
}, { timestamps: true });

membershipSchema.index({ organization: 1, user: 1 }, { unique: true });
membershipSchema.index({ user: 1, status: 1 });
membershipSchema.index({ organization: 1, status: 1, role: 1 });
export const Membership = mongoose.models.Membership as mongoose.Model<MembershipDocument> || mongoose.model<MembershipDocument>("Membership", membershipSchema);
