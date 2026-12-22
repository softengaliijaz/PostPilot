import { randomUUID } from "node:crypto";
import Post from "../models/Post.js";
import Log from "../models/PublishingLog.js";
import Automation from "../models/Automation.js";
import {
  platforms,
  syncLibrary,
  videoFile,
} from "../services/library.service.js";
import { syncHistory, refreshStatus, verifyDestinations } from "../services/history.service.js";
import {
  checkVideo,
  submitVideo,
  outcome,
} from "../integrations/uploadPost.js";
import { decryptSecret } from "../utils/tokenEncryption.js";
import { adapters, directAccount } from "../services/direct.service.js";

export const timezone = () => process.env.DEFAULT_TIMEZONE || "Asia/Karachi";

export function localClock(now) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone(),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const fields = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    date: [fields.year, fields.month, fields.day].join("-"),
    time: fields.hour + ":" + fields.minute,
  };
}

async function reserve(platform, posts, date) {
  const logs = await Log.find({ platform, deliveryKey: { $exists: true } });
  const active = logs.find((log) => ["pending", "retry"].includes(log.status));
  if (active) return active;
  const dailySlot = date + "-" + platform;
  if (
    logs.some(
      (log) =>
        log.dailySlot === dailySlot ||
        (log.status === "published" &&
          localClock(log.attemptedAt).date === date),
    )
  )
    return;
  const completed = new Set(
    logs
      .filter((log) => log.status === "published")
      .map((log) => String(log.postId)),
  );
  const post = posts.find((item) => !completed.has(item.id));
  if (!post?.available || logs.some((log) => String(log.postId) === post.id))
    return;
  const deliveryKey = post.id + "-" + platform;
  try {
    return await Log.create({
      postId: post._id,
      platform,
      dailySlot,
      deliveryKey,
      status: "retry",
      requestId: randomUUID(),
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
}

export async function deliver(log, post, settings, key, now) {
  const lease = randomUUID();
  const claimed = await Log.findOneAndUpdate(
    {
      _id: log._id,
      status: { $in: ["pending", "retry"] },
      $and: [
        { $or: [{ leaseUntil: null }, { leaseUntil: { $lte: now } }] },
        { $or: [{ nextCheck: null }, { nextCheck: { $lte: now } }] },
      ],
    },
    { lease, leaseUntil: new Date(+now + 15 * 60000) },
    { returnDocument: "after" },
  );
  if (!claimed) return;
  const { platform, requestId } = claimed;
  const sending = claimed.status === "retry";
  const filter = { _id: log._id, lease, status: { $ne: "published" } };
  const update = {
    leaseUntil: null,
    lease: null,
    status: "pending",
    nextCheck: new Date(+now + 60000),
    errorMessage: "",
  };
  if (!settings.profile) {
    // A terminated worker could have sent the video already. Reconcile via
    // platform history instead of repeating an uncertain direct upload.
    let result = { status: "review", errorMessage: "Check the platform and sync before retrying." };
    if (sending && platform !== "tiktok") {
      const write = await Log.updateOne(filter, {
        status: "pending", attemptedAt: now, $inc: { attempts: 1 },
      });
      if (!write.matchedCount) return;
      try {
        const account = await directAccount(platform);
        const file = await videoFile(post.videoPath);
        result = await adapters[platform].publish(account, file, post.captions.get(platform));
      } catch {
        result.errorMessage = "Direct upload unconfirmed. Check the platform, permissions and source video.";
      }
    }
    await Log.updateOne(filter, { ...update, ...result, nextCheck: null });
    await refreshStatus(post);
    return;
  }
  try {
    let result;
    if (sending) {
      const file = await videoFile(post.videoPath);
      // Persist intent before sending. After a crash poll this ID instead of sending twice.
      const write = await Log.updateOne(filter, {
        status: "pending",
        attemptedAt: now,
        $inc: { attempts: 1 },
      });
      if (!write.matchedCount) return;
      result = await submitVideo(
        key,
        settings.profile,
        file,
        platform,
        post.captions.get(platform),
        requestId,
        settings.linkedinPage,
        settings.facebookPage,
      );
      update.requestId = result.request_id || requestId;
    } else {
      result = await checkVideo(key, requestId);
    }
    Object.assign(update, outcome(result, platform));
  } catch (error) {
    if (
      sending &&
      (error.statusCode === 429 || error.code === "ENOENT") &&
      claimed.attempts < 4
    ) {
      update.status = "retry";
      update.nextCheck = new Date(+now + 300000 * 2 ** claimed.attempts);
      update.errorMessage =
        "Rate limited or video offline. Retrying automatically.";
      if (error.code === "ENOENT") update.$inc = { attempts: 1 };
    } else if (
      sending &&
      error.statusCode >= 400 &&
      error.statusCode < 500 &&
      error.statusCode !== 408
    ) {
      update.status = "failed";
      update.errorMessage =
        "Upload rejected (HTTP " +
        error.statusCode +
        "). Check provider settings.";
    } else {
      update.errorMessage = "Waiting for confirmation from Upload-Post.";
    }
  }
  if (!sending && update.status === "pending") {
    update.checks = claimed.checks + 1;
    if (update.checks >= 60) {
      update.status = "review";
      update.errorMessage =
        "Unconfirmed after 60 checks. Verify the request before retrying.";
    }
  }
  await Log.updateOne(filter, update);
  await refreshStatus(post);
}

export async function runDaily(now = new Date()) {
  const startedAt = Date.now();
  await Promise.all([Post.init(), Log.init()]);
  const settings = await Automation.findById("daily").select("+encryptedKey");
  const clock = localClock(now);
  const due =
    settings?.enabled &&
    clock.time >= settings.time &&
    settings.lastChecked !== clock.date;
  if (
    !settings?.lastScan ||
    settings.issue ||
    now - settings.lastScan >= 300000 ||
    due
  ) {
    const warnings = await syncLibrary();
    await Automation.updateOne(
      { _id: "daily" },
      { lastScan: now, warnings, issue: "" },
      { upsert: true },
    );
  }
  if (!settings?.enabled) return;
  const key = settings.profile ? decryptSecret(settings.encryptedKey) : null;
  const targets = settings.profile ? platforms :
    platforms.filter(p => p !== "tiktok" && settings.names?.has(p));
  const posts = await Post.find({ sourceKey: { $exists: true } }).sort({
    sourceKey: 1,
  });
  if (due) {
    const verified = await syncHistory(settings, key);
    settings.facebookPage = verified.facebookPage;
    if (!(await Automation.exists({ _id: "daily", enabled: true }))) return;
    for (const platform of targets)
      await reserve(platform, posts, clock.date);
    await Automation.updateOne({ _id: "daily" }, { lastChecked: clock.date });
  }
  const deliveries = await Log.find({
    platform: { $in: targets },
    deliveryKey: { $exists: true },
    status: { $in: ["pending", "retry"] },
  });
  if (key && !due && deliveries.some(log => log.status === "retry" && (!log.nextCheck || log.nextCheck <= now))) {
    const verified = await verifyDestinations(settings, key);
    settings.facebookPage = verified.facebookPage;
  }
  for (const log of deliveries) {
    if (!(await Automation.exists({ _id: "daily", enabled: true }))) return;
    const post = posts.find((p) => p._id.equals(log.postId));
    if (post) await deliver(log, post, settings, key, new Date(+now + Date.now() - startedAt));
  }
}

export function startDailyWorker() {
  async function tick() {
    let delay = 30000;
    try {
      await runDaily();
    } catch (error) {
      delay = 300000;
      const issue = error.statusCode
        ? error.message
        : "Daily check failed. Check the content drive, episode numbers, database and encryption key.";
      console.error("Daily worker:", issue);
      await Automation.updateOne(
        { _id: "daily" },
        { issue },
        { upsert: true },
      ).catch(() => {});
    }
    setTimeout(tick, delay).unref();
  }
  void tick();
}
