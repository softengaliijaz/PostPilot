import mongoose from "mongoose";

const automationSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "daily" },
    enabled: { type: Boolean, default: false },
    time: { type: String, default: "09:00" },
    linkedinPage: String,
    facebookPage: String,
    freePlan: Boolean,
    syncedAt: Date,
    lastChecked: String,
    profile: String,
    encryptedKey: { type: String, select: false },
    directTokens: { type: Map, of: String, select: false },
    accounts: { type: Map, of: String },
    names: { type: Map, of: String },
    lastScan: Date,
    warnings: [String],
    issue: String,
  },
  { timestamps: true },
);

export default mongoose.model("Automation", automationSchema);
