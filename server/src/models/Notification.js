import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['publishing_success', 'publishing_failure', 'scheduled_reminder', 'account', 'system'], default: 'system' },
  read: { type: Boolean, default: false },
}, { timestamps: true });

notificationSchema.index({ read: 1, createdAt: -1 });
export default mongoose.model('Notification', notificationSchema);
