import { Router } from "express";
import Post from "../models/Post.js";
import SocialAccount from "../models/SocialAccount.js";
import PublishingLog from "../models/PublishingLog.js";
import asyncHandler from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

const router = Router();

router.get(
  "/overview",
  asyncHandler(async (req, res) => {
    const [connectedAccounts, published, scheduled, failed, recent] =
      await Promise.all([
        SocialAccount.countDocuments({ connectionStatus: "connected" }),
        Post.countDocuments({ status: "published" }),
        Post.countDocuments({ status: "scheduled" }),
        Post.countDocuments({ status: "failed" }),
        Post.find().sort({ updatedAt: -1 }).limit(5).populate("media"),
      ]);
    sendSuccess(res, 200, {
      totalConnectedAccounts: connectedAccounts,
      totalPublishedPosts: published,
      scheduledPosts: scheduled,
      failedPosts: failed,
      recentPosts: recent,
    });
  }),
);

router.get(
  "/activity",
  asyncHandler(async (req, res) => {
    const activity = await PublishingLog.find()
      .sort({ attemptedAt: -1 })
      .limit(100)
      .populate("postId", "title");
    sendSuccess(res, 200, activity);
  }),
);
export default router;
