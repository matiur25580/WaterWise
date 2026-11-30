import mongoose, { Schema } from "mongoose";

export interface UserDocument extends mongoose.Document {
  email: string;
  displayName: string;
  passwordHash: string;
  status: "active" | "suspended";
}

const userSchema = new Schema<UserDocument>({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  displayName: { type: String, required: true, trim: true, maxlength: 100 },
  passwordHash: { type: String, required: true, select: false },
  status: { type: String, enum: ["active", "suspended"], default: "active", required: true }
}, { timestamps: true });

userSchema.index({ email: 1 }, { unique: true });
export const User = mongoose.models.User as mongoose.Model<UserDocument> || mongoose.model<UserDocument>("User", userSchema);
