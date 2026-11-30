import mongoose, { Schema, Types } from "mongoose";

export interface RefreshSessionDocument extends mongoose.Document {
  user: Types.ObjectId;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date;
  revokedAt?: Date;
  replacedByTokenHash?: string;
  userAgent?: string;
  ipAddress?: string;
}

const refreshSessionSchema = new Schema<RefreshSessionDocument>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  familyId: { type: String, required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
  usedAt: Date,
  revokedAt: Date,
  replacedByTokenHash: String,
  userAgent: { type: String, maxlength: 500 },
  ipAddress: { type: String, maxlength: 100 }
}, { timestamps: true });

refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
refreshSessionSchema.index({ user: 1, familyId: 1, revokedAt: 1 });
export const RefreshSession = mongoose.models.RefreshSession as mongoose.Model<RefreshSessionDocument> || mongoose.model<RefreshSessionDocument>("RefreshSession", refreshSessionSchema);
