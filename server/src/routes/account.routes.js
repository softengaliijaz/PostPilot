import { Router } from 'express';
import SocialAccount from '../models/SocialAccount.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';

const router = Router();
router.get('/', asyncHandler(async (req, res) => {
  const items = await SocialAccount.find().sort({ platform: 1 });
  sendSuccess(res, 200, items);
}));
router.get('/:id', asyncHandler(async (req, res) => {
  const item = await SocialAccount.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Account not found');
  sendSuccess(res, 200, item);
}));
router.delete('/:id', asyncHandler(async (req, res) => {
  const item = await SocialAccount.findByIdAndDelete(req.params.id);
  if (!item) throw new ApiError(404, 'Account not found');
  sendSuccess(res, 200, item, 'Account disconnected');
}));
export default router;
