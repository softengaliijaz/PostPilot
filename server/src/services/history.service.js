import Post from "../models/Post.js";
import Log from "../models/PublishingLog.js";
import Automation from "../models/Automation.js";
import ApiError from "../utils/ApiError.js";
import { encryptSecret } from "../utils/tokenEncryption.js";
import { platforms } from "./library.service.js";
import { findProfile, inspectProfile, readHistory } from "../integrations/uploadPost.js";
import { adapters, directAccount } from "./direct.service.js";

const normalize = (text) =>
  String(text || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/#[\p{L}\p{N}_]+/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export function matchPost(posts, caption) {
  const remote = normalize(caption);
  if (remote.length < 40) return null;
  const matches = posts.filter((post) =>
    [...post.captions.values(), ...post.historyCaptions].some((text) => {
      const local = normalize(text);
      return (
        local === remote ||
        (Math.min(local.length, remote.length) >= 90 &&
          (local.startsWith(remote) || remote.startsWith(local)))
      );
    }),
  );
  return matches.length === 1 ? matches[0] : null;
}

export async function refreshStatus(post) {
  const logs = await Log.find({ postId: post._id });
  const success = logs.filter((log) => log.status === "published");
  const done = success.length === platforms.length;
  const failed = logs.some((log) => ["failed", "review"].includes(log.status));
  const active = logs.some((log) => ["pending", "retry"].includes(log.status));
  const status = done
    ? "published"
    : failed
      ? "failed"
      : active
        ? "processing"
        : "pending";
  const publishedAt = done
    ? new Date(Math.max(...success.map((log) => log.attemptedAt.getTime())))
    : null;
  await Post.updateOne(
    { _id: post._id, status: { $ne: status } },
    { status, publishedAt },
  );
}

export async function verifyDestinations(settings, key) {
  const { profile, freePlan } = await findProfile(key, settings.profile);
  const destinations = await inspectProfile(key, profile, settings);
  if (
    settings.accounts &&
    platforms.some((p) => settings.accounts.get(p) !== destinations.accounts[p])
  ) {
    throw new ApiError(
      409,
      "Connected account changed. Restore the original accounts to keep their upload history.",
    );
  }
  if (freePlan && settings.enabled)
    throw new ApiError(409, "TikTok requires a paid Upload-Post plan. Pause and sync before resuming.");
  return { profile, freePlan, ...destinations };
}

export async function syncHistory(settings, key, connecting = false) {
  const direct = !settings.profile && !key;
  const verified = direct ? {} : await verifyDestinations(settings, key);
  const { profile, linkedinPage } = verified;
  const targets = direct ? platforms.filter(p => settings.names?.has(p)) : platforms;
  if (!targets.length) throw new ApiError(409, "Connect an account before scanning.");
  const posts = await Post.find({ sourceKey: { $exists: true } });
  const matches = new Map();
  for (const platform of targets) {
    const feed = await (direct
      ? adapters[platform].history(await directAccount(platform))
      : readHistory(key, profile, platform, linkedinPage)).catch(
      () => {
        throw new ApiError(
          502,
          "Could not read " +
            platform +
            " history. Check account access and app permissions.",
        );
      },
    );
    for (const item of feed) {
      const post = matchPost(posts, item.caption);
      if (!post) continue;
      const deliveryKey = post.id + "-" + platform;
      const timestamp = Date.parse(item.timestamp);
      matches.set(deliveryKey, {
        deliveryKey,
        postId: post._id,
        platform,
        imported: true,
        status: "published",
        attemptedAt: Number.isFinite(timestamp)
          ? new Date(timestamp)
          : new Date(),
        publishedUrl: /^https:\/\//i.test(item.permalink) ? item.permalink : "",
        errorMessage: "",
      });
    }
  }
  // Commit matches only after every connected account was checked.
  for (const match of matches.values()) {
    const existing = await Log.findOne({ deliveryKey: match.deliveryKey });
    if (existing?.status === "published") continue;
    await Log.updateOne(
      { deliveryKey: match.deliveryKey },
      { $set: match },
      { upsert: true },
    );
  }
  for (const post of posts) await refreshStatus(post);
  const update = { syncedAt: new Date(), ...verified, issue: "" };
  if (connecting && !direct)
    Object.assign(update, {
      encryptedKey: encryptSecret(key),
      enabled: false,
    });
  await Automation.updateOne({ _id: "daily" }, update, { upsert: true });
  return verified;
}
