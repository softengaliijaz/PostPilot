import mongoose from 'mongoose';

const scheduledPostSchema = new mongoose.Schema({
  postId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true, unique: true },
  scheduledAt: { type: Date, required: true },
  timezone: { type: String, default: 'Asia/Karachi' },
  jobId: { type: String, default: null },
  status: { type: String, enum: ['scheduled', 'processing', 'completed', 'failed', 'cancelled'], default: 'scheduled', index: true },
  retryCount: { type: Number, default: 0, min: 0 },
}, { timestamps: true });

scheduledPostSchema.index({ scheduledAt: 1 });
export default mongoose.model('ScheduledPost', scheduledPostSchema);
