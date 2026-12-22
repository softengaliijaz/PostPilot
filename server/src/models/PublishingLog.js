import mongoose from "mongoose";

const publishingLogSchema = new mongoose.Schema(
  {
    deliveryKey: { type: String, unique: true, sparse: true },
    dailySlot: { type: String, unique: true, sparse: true },
    imported: Boolean,
    leaseUntil: Date,
    lease: String,
    requestId: String,
    attempts: { type: Number, default: 0 },
    checks: { type: Number, default: 0 },
    nextCheck: Date,
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      required: true,
    },
    socialAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SocialAccount",
      default: null,
    },
    platform: {
      type: String,
      enum: ["facebook", "instagram", "tiktok", "linkedin"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "published", "failed", "review", "retry"],
      required: true,
    },
    errorMessage: { type: String, default: "" },
    publishedUrl: { type: String, default: "" },
    attemptedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

publishingLogSchema.index({ postId: 1, platform: 1, attemptedAt: -1 });
export default mongoose.model("PublishingLog", publishingLogSchema);
