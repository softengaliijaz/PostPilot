import { Router } from 'express';
import { z } from 'zod';
import ScheduledPost from '../models/ScheduledPost.js';
import Post from '../models/Post.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';

const router = Router();
router.get('/', asyncHandler(async (req, res) => {
  const items = await ScheduledPost.find().populate('postId').sort({ scheduledAt: 1 });
  sendSuccess(res, 200, items);
}));

router.post('/', asyncHandler(async (req, res) => {
  const parsed = z.object({ postId: z.string(), scheduledAt: z.string().datetime({ offset: true }), timezone: z.string().optional() }).safeParse(req.body);
  if (!parsed.success) throw new ApiError(400, 'Invalid schedule data', parsed.error.issues);
  const post = await Post.findById(parsed.data.postId);
  if (!post) throw new ApiError(404, 'Post not found');
  const scheduledAt = new Date(parsed.data.scheduledAt);
  if (scheduledAt <= new Date()) throw new ApiError(400, 'Scheduled time must be in the future');
  post.status = 'scheduled';
  post.scheduledAt = scheduledAt;
  await post.save();
  const item = await ScheduledPost.findOneAndUpdate(
    { postId: post.id },
    { scheduledAt, timezone: parsed.data.timezone || 'Asia/Karachi', status: 'scheduled' },
    { upsert: true, new: true, runValidators: true },
  );
  sendSuccess(res, 201, item, 'Post scheduled');
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const parsed = z.object({ scheduledAt: z.string().datetime({ offset: true }) }).safeParse(req.body);
  if (!parsed.success) throw new ApiError(400, 'Invalid schedule data');
  const scheduledAt = new Date(parsed.data.scheduledAt);
  if (scheduledAt <= new Date()) throw new ApiError(400, 'Scheduled time must be in the future');
  const item = await ScheduledPost.findByIdAndUpdate(req.params.id, { scheduledAt }, { new: true, runValidators: true });
  if (!item) throw new ApiError(404, 'Schedule not found');
  await Post.findByIdAndUpdate(item.postId, { scheduledAt, status: 'scheduled' });
  sendSuccess(res, 200, item, 'Schedule updated');
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const item = await ScheduledPost.findByIdAndUpdate(req.params.id, { status: 'cancelled' }, { new: true });
  if (!item) throw new ApiError(404, 'Schedule not found');
  await Post.findByIdAndUpdate(item.postId, { status: 'cancelled', scheduledAt: null });
  sendSuccess(res, 200, item, 'Schedule cancelled');
}));

export default router;
