import mongoose from 'mongoose';

const publishingLogSchema = new mongoose.Schema({
  postId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
  socialAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'SocialAccount', default: null },
  platform: { type: String, enum: ['facebook', 'instagram', 'tiktok', 'linkedin'], required: true },
  status: { type: String, enum: ['pending', 'published', 'failed'], required: true },
  errorMessage: { type: String, default: '' },
  publishedUrl: { type: String, default: '' },
  attemptedAt: { type: Date, default: Date.now },
}, { timestamps: true });

publishingLogSchema.index({ postId: 1, platform: 1 }, { unique: true });
export default mongoose.model('PublishingLog', publishingLogSchema);
