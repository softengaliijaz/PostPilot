import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import Media from '../models/Media.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';

const router = Router();
const uploadDir = path.resolve(process.env.MEDIA_UPLOAD_DIR || 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename(req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${extension}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    callback(null, /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype) || /^video\/(mp4|webm|quicktime)$/.test(file.mimetype));
  },
});

router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const filter = {};
  if (req.query.type) filter.mimeType = { $regex: `^${req.query.type}/`, $options: 'i' };
  if (req.query.search) filter.originalName = { $regex: req.query.search, $options: 'i' };
  const [items, total] = await Promise.all([
    Media.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Media.countDocuments(filter),
  ]);
  sendSuccess(res, 200, items, 'Media retrieved', { page, limit, total, pages: Math.ceil(total / limit) });
}));

router.post('/upload', upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'A supported image or video file is required');
  const item = await Media.create({
    originalName: req.file.originalname,
    fileName: req.file.filename,
    mimeType: req.file.mimetype,
    fileSize: req.file.size,
    storageProvider: 'local',
    storagePath: `/uploads/${req.file.filename}`,
  });
  sendSuccess(res, 201, item, 'Media uploaded');
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const item = await Media.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Media not found');
  const absolutePath = path.resolve(uploadDir, item.fileName);
  if (fs.existsSync(absolutePath)) fs.unlinkSync(absolutePath);
  await item.deleteOne();
  sendSuccess(res, 200, null, 'Media deleted');
}));
export default router;
