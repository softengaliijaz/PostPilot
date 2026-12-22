import { Router } from "express";
import { randomBytes } from "node:crypto";
import cookieParser from "cookie-parser";
import { apps, fields, callbackURL, saveApp, saveConnections, directAccount, adapters } from "../services/direct.service.js";
import Automation from "../models/Automation.js";
import Post from "../models/Post.js";
import Log from "../models/PublishingLog.js";
import { videoFile } from "../services/library.service.js";
import { refreshStatus } from "../services/history.service.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess } from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = Router();
const sessions = new Map();
const ttl = 10 * 60 * 1000;
const cookie = "postpilot_auth";
const cookiePath = "/api/v1/direct";
router.use(cookieParser());
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "GET" && !req.is("application/json")) return next(new ApiError(415, "JSON required"));
  next();
});

router.get("/", asyncHandler(async (req, res) => {
  const settings = await Automation.findById("daily");
  sendSuccess(res, 200, {
    enabled: Boolean(settings?.enabled), legacy: Boolean(settings?.profile),
    names: settings?.names || {}, ready: Boolean(process.env.TOKEN_ENCRYPTION_KEY),
    providers: Object.keys(apps).map(provider => ({
      provider, configured: Boolean(apps[provider].configured()),
      callback: callbackURL(provider), fields: fields[provider],
    })),
  });
}));

router.param("provider", (req, res, next, name) => {
  if (!Object.hasOwn(apps, name)) return next(new ApiError(404, "Unknown network"));
  next();
});

async function requirePaused() {
  const settings = await Automation.findById("daily");
  if (settings?.enabled || settings?.profile) throw new ApiError(409, "Direct setup requires a paused direct queue.");
  if (!process.env.TOKEN_ENCRYPTION_KEY) throw new ApiError(503, "Configure TOKEN_ENCRYPTION_KEY on the server.");
}

router.put("/:provider/config", asyncHandler(async (req, res) => {
  await requirePaused();
  await saveApp(req.params.provider, req.body);
  sendSuccess(res, 200, null);
}));

router.post("/:provider/connect", asyncHandler(async (req, res) => {
  await requirePaused();
  const { provider } = req.params;
  if (!apps[provider].configured()) throw new ApiError(409, "Configure the developer app first.");
  if (new URL(callbackURL(provider)).hostname !== req.hostname)
    throw new ApiError(409, "Open PostPilot on the same host as the registered callback.");
  const state = randomBytes(32).toString("hex");
  const verifier = randomBytes(48).toString("hex");
  const url = apps[provider].authorize(state, verifier);
  sessions.set(state, { provider, verifier, expires: Date.now() + ttl });
  setTimeout(() => sessions.delete(state), ttl).unref();
  res.cookie(cookie, state, { httpOnly: true, sameSite: "lax", maxAge: ttl, path: cookiePath, secure: req.secure });
  sendSuccess(res, 200, { url });
}));

router.get("/:provider/callback", asyncHandler(async (req, res) => {
  const { state, code } = req.query;
  const session = sessions.get(state);
  const { provider } = req.params;
  if (!session || session.provider !== provider || state !== req.cookies[cookie] || session.expires <= Date.now())
    throw new ApiError(400, "Invalid or expired sign-in. Start again from Accounts.");
  sessions.delete(state);
  res.clearCookie(cookie, { path: cookiePath });
  try {
    await requirePaused();
    if (typeof code !== "string" || !code) throw new Error("Cancelled");
    const result = await apps[provider].connect(code, session.verifier);
    await saveConnections(provider, provider === "meta" ? result : { [provider]: result });
    res.redirect("/accounts?connected=" + provider);
  } catch {
    res.redirect("/accounts?failed=" + provider);
  }
}));

router.post("/:provider/disconnect", asyncHandler(async (req, res) => {
  await requirePaused();
  const unset = { syncedAt: 1 };
  for (const p of req.params.provider === "meta" ? ["facebook", "instagram"] : [req.params.provider]) {
    unset["directTokens." + p] = 1;
    unset["names." + p] = 1;
  }
  await Automation.updateOne({ _id: "daily", enabled: false }, { $unset: unset });
  sendSuccess(res, 200, null);
}));

router.post("/draft/:id", asyncHandler(async (req, res) => {
  const settings = await Automation.findById("daily");
  if (!settings?.syncedAt || settings.profile || req.body?.confirmed !== true)
    throw new ApiError(409, "Sync and confirm the draft first.");
  const account = await directAccount("tiktok");
  const post = await Post.findOne({ _id: req.params.id, sourceKey: { $exists: true }, available: true });
  if (!post) throw new ApiError(404, "Video unavailable.");
  const file = await videoFile(post.videoPath);
  let log;
  try {
    log = await Log.create({ postId: post._id, platform: "tiktok", deliveryKey: post.id + "-tiktok",
      status: "review", errorMessage: "Check TikTok inbox before sending another draft." });
  } catch (error) {
    if (error.code === 11000) throw new ApiError(409, "This video already has a TikTok entry.");
    throw error;
  }
  try {
    const requestId = await adapters.tiktok.draft(account, file);
    await Log.updateOne({ _id: log._id, status: "review" }, { requestId, errorMessage: "Finish publishing from your TikTok inbox, then sync." });
  } catch {
    throw new ApiError(502, "Draft delivery unconfirmed. Check your TikTok inbox.");
  } finally {
    await refreshStatus(post);
  }
  sendSuccess(res, 200, null);
}));

export default router;
