import mongoose from 'mongoose';

const socialAccountSchema = new mongoose.Schema({
  platform: { type: String, enum: ['facebook', 'instagram', 'tiktok', 'linkedin'], required: true },
  accountName: { type: String, required: true },
  platformAccountId: { type: String, default: '' },
  accountType: { type: String, default: '' },
  connectionStatus: { type: String, enum: ['connected', 'disconnected', 'expired', 'coming_soon'], default: 'coming_soon' },
  accessTokenEncrypted: { type: String, select: false },
  refreshTokenEncrypted: { type: String, select: false },
  tokenExpiresAt: Date,
  permissions: [String],
  metadata: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

socialAccountSchema.index({ platform: 1 });
socialAccountSchema.index({ platform: 1, platformAccountId: 1 }, { unique: true, sparse: true });
export default mongoose.model('SocialAccount', socialAccountSchema);
