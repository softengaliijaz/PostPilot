import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
  {
    sourceKey: { type: String, unique: true, sparse: true },
    historyCaptions: [String],
    videoPath: String,
    captions: { type: Map, of: String },
    available: Boolean,
    title: { type: String, trim: true, maxlength: 160, default: "" },
    caption: { type: String, trim: true, maxlength: 10000, default: "" },
    media: [{ type: mongoose.Schema.Types.ObjectId, ref: "Media" }],
    selectedPlatforms: [
      { type: String, enum: ["facebook", "instagram", "tiktok", "linkedin"] },
    ],
    selectedAccounts: [
      { type: mongoose.Schema.Types.ObjectId, ref: "SocialAccount" },
    ],
    status: {
      type: String,
      enum: [
        "draft",
        "pending",
        "scheduled",
        "processing",
        "published",
        "failed",
        "cancelled",
      ],
      default: "draft",
      index: true,
    },
    scheduledAt: { type: Date, default: null },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

postSchema.index({ status: 1, createdAt: -1 });
postSchema.index({ scheduledAt: 1 });

export default mongoose.model("Post", postSchema);
