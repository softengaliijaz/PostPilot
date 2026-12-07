import { Router } from 'express';
import Notification from '../models/Notification.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';

const router = Router();
router.get('/', asyncHandler(async (req, res) => {
  const items = await Notification.find().sort({ createdAt: -1 }).limit(50);
  sendSuccess(res, 200, items);
}));
router.patch('/:id/read', asyncHandler(async (req, res) => {
  const item = await Notification.findByIdAndUpdate(req.params.id, { read: true }, { new: true });
  if (!item) throw new ApiError(404, 'Notification not found');
  sendSuccess(res, 200, item);
}));
export default router;
