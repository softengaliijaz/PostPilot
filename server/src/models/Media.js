import mongoose from 'mongoose';

const mediaSchema = new mongoose.Schema({
  originalName: { type: String, required: true },
  fileName: { type: String, required: true },
  mimeType: { type: String, required: true },
  fileSize: { type: Number, required: true },
  storageProvider: { type: String, enum: ['local'], default: 'local' },
  storagePath: { type: String, required: true },
}, { timestamps: true });

export default mongoose.model('Media', mediaSchema);
