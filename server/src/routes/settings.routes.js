import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';

const router = Router();
router.get('/', (req, res) => sendSuccess(res, 200, {
  timezone: process.env.DEFAULT_TIMEZONE || 'Asia/Karachi',
  preferences: { theme: 'system', emailNotifications: true, scheduleReminders: true },
}));
router.put('/', asyncHandler(async (req, res) => {
  const parsed = z.object({
    timezone: z.string().trim().min(1).max(100).optional(),
    preferences: z.object({
      theme: z.enum(['light', 'dark', 'system']).optional(),
      emailNotifications: z.boolean().optional(),
      scheduleReminders: z.boolean().optional(),
    }).optional(),
  }).strict().safeParse(req.body);
  if (!parsed.success) throw new ApiError(400, 'Invalid settings data', parsed.error.issues);
  sendSuccess(res, 200, {
    timezone: parsed.data.timezone || process.env.DEFAULT_TIMEZONE || 'Asia/Karachi',
    preferences: parsed.data.preferences || { theme: 'system', emailNotifications: true, scheduleReminders: true },
  }, 'Settings updated');
}));
export default router;
