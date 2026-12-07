import { Router } from 'express';
import Post from '../models/Post.js';
import PublishingLog from '../models/PublishingLog.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';

const router = Router();

router.get('/overview', asyncHandler(async (req, res) => {
  const [posts, logs] = await Promise.all([
    Post.countDocuments(),
    PublishingLog.find().sort({ attemptedAt: -1 }).limit(100),
  ]);
  const published = logs.filter((item) => item.status === 'published').length;
  const failed = logs.filter((item) => item.status === 'failed').length;
  sendSuccess(res, 200, {
    totalPosts: posts,
    publishedAttempts: published,
    failedAttempts: failed,
    successRate: logs.length ? Math.round((published / logs.length) * 100) : 0,
    engagementMetricsAvailable: false,
  });
}));

router.get('/platforms', asyncHandler(async (req, res) => {
  const data = await PublishingLog.aggregate([
    { $group: { _id: '$platform', published: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } }, failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } } } },
  ]);
  sendSuccess(res, 200, data);
}));
export default router;
