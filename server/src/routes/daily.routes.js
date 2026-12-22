import { Router } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import Post from "../models/Post.js";
import Log from "../models/PublishingLog.js";
import Automation from "../models/Automation.js";
import { timezone } from "../jobs/daily.job.js";
import { syncHistory, refreshStatus } from "../services/history.service.js";
import {
  platforms,
  videoFile,
  syncLibrary,
} from "../services/library.service.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess } from "../utils/ApiResponse.js";
import { decryptSecret } from "../utils/tokenEncryption.js";

const router = Router();
router.use((req, res, next) => {
  if (!["GET", "HEAD"].includes(req.method) && !req.is("application/json"))
    return next(new ApiError(415, "JSON required"));
  next();
});

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const [settings, posts, logs] = await Promise.all([
      Automation.findById("daily").select("-accounts").lean(),
      Post.find({ sourceKey: { $exists: true } })
        .sort({ sourceKey: 1 })
        .select("title status sourceKey available")
        .lean(),
      Log.find({ deliveryKey: { $exists: true } })
        .select("-lease -leaseUntil")
        .lean(),
    ]);
    const byKey = new Map(logs.map((log) => [log.deliveryKey, log]));
    const items = posts.map((post) => ({
      ...post,
      results: Object.fromEntries(
        platforms.map((p) => [p, byKey.get(post._id + "-" + p) || null]),
      ),
    }));
    sendSuccess(res, 200, {
      ...settings,
      direct: !settings?.profile,
      timezone: timezone(),
      platforms,
      items,
    });
  }),
);

router.get(
  "/:id/video",
  asyncHandler(async (req, res) => {
    const post = await Post.findOne({
      _id: req.params.id,
      sourceKey: { $exists: true },
    });
    if (!post) throw new ApiError(404, "Video not found");
    res.sendFile(await videoFile(post.videoPath));
  }),
);

router.post(
  "/sync",
  asyncHandler(async (req, res) => {
    const settings =
      (await Automation.findById("daily").select("+encryptedKey")) ||
      new Automation();
    if (settings.enabled)
      throw new ApiError(409, "Pause publishing before syncing manually.");
    if (!settings.profile && !req.body?.key && !Object.keys(req.body || {}).length) {
      const warnings = await syncLibrary();
      await syncHistory(settings, null);
      await Automation.updateOne({ _id: "daily" }, { warnings, lastScan: new Date() });
      return sendSuccess(res, 200, null, "History synced");
    }
    if (!settings.profile && settings.accounts?.size)
      throw new ApiError(409, "Direct connections already own this queue.");
    const parsed = z
      .object({
        profile: z
          .string()
          .trim()
          .regex(/^[\w@-]{1,120}$/).optional(),
        linkedinPage: z.string().trim().regex(/^\d+$/).optional(),
        key: z.string().trim().min(1).max(2048),
      })
      .strict()
      .safeParse(req.body);
    if (
      !parsed.success &&
      (!settings.encryptedKey || Object.keys(req.body).length)
    )
      throw new ApiError(
        400,
        "Enter the Upload-Post API key and check any optional profile or Page details.",
      );
    if (!process.env.TOKEN_ENCRYPTION_KEY)
      throw new ApiError(503, "Configure the server encryption key.");
    if (parsed.success) {
      if (
        settings.profile &&
        ((parsed.data.profile && settings.profile !== parsed.data.profile) ||
          (parsed.data.linkedinPage && settings.linkedinPage !== parsed.data.linkedinPage))
      ) {
        throw new ApiError(
          409,
          "This list belongs to a different profile or Page.",
        );
      }
      settings.profile ||= parsed.data.profile;
      settings.linkedinPage ||= parsed.data.linkedinPage;
    }
    const warnings = await syncLibrary();
    await syncHistory(
      settings,
      parsed.success ? parsed.data.key : decryptSecret(settings.encryptedKey),
      true,
    );
    await Automation.updateOne(
      { _id: "daily" },
      { warnings, lastScan: new Date() },
    );
    sendSuccess(res, 200, null, "History synced");
  }),
);

router.put(
  "/",
  asyncHandler(async (req, res) => {
    const parsed = z
      .object({
        enabled: z.boolean(),
        time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      })
      .strict()
      .safeParse(req.body);
    if (!parsed.success) throw new ApiError(400, "Invalid publishing settings");
    const filter = { _id: "daily" };
    if (parsed.data.enabled) {
      filter.syncedAt = { $ne: null };
      filter.freePlan = { $ne: true };
    }
    const updated = await Automation.findOneAndUpdate(filter, parsed.data);
    if (!updated)
      throw new ApiError(
        409,
        "Sync connected accounts before enabling publication.",
      );
    sendSuccess(res, 200, null);
  }),
);

router.post(
  "/:id/:platform/resolve",
  asyncHandler(async (req, res) => {
    const { id, platform } = req.params;
    const settings = await Automation.findById("daily");
    if (!settings?.profile && (!settings?.names?.has(platform) || (platform === "tiktok" && req.body.action === "retry")))
      throw new ApiError(409, "Use a connected destination. TikTok drafts require a separate confirmation.");
    if (
      !platforms.includes(platform) ||
      !["published", "retry"].includes(req.body.action)
    )
      throw new ApiError(400, "Invalid action");
    if (
      !(await Automation.exists({
        _id: "daily",
        enabled: false,
        syncedAt: { $ne: null },
      }))
    )
      throw new ApiError(409, "Pause and sync first.");
    const post = await Post.findOne({ _id: id, sourceKey: { $exists: true } });
    if (!post) throw new ApiError(404, "Video not found");
    const deliveryKey = post.id + "-" + platform;
    const log = await Log.findOne({ deliveryKey });
    if (log && !["review", "failed"].includes(log.status))
      throw new ApiError(409, "Delivery is already active or complete.");
    if (req.body.action === "retry") {
      if (!log) throw new ApiError(409, "No failed upload");
      await Log.updateOne(
        { _id: log._id, status: log.status },
        {
          status: "retry",
          requestId: randomUUID(),
          nextCheck: null,
          checks: 0,
          attempts: 0,
          errorMessage: "",
        },
      );
    } else {
      await Log.updateOne(
        { deliveryKey },
        {
          postId: id,
          platform,
          imported: true,
          status: "published",
          errorMessage: "",
        },
        { upsert: true },
      );
    }
    await refreshStatus(post);
    sendSuccess(res, 200, null);
  }),
);

export default router;
