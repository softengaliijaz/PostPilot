import mongoose from "mongoose";
import { meta, facebook, instagram } from "../integrations/direct/meta.js";
import { linkedin } from "../integrations/direct/linkedin.js";
import { tiktok } from "../integrations/direct/tiktok.js";
import Automation from "../models/Automation.js";
import ApiError from "../utils/ApiError.js";
import { encryptSecret, decryptSecret } from "../utils/tokenEncryption.js";

export const adapters = { facebook, instagram, linkedin, tiktok };
export const apps = { meta, linkedin, tiktok };
export const fields = {
  meta: ["FACEBOOK_APP_ID", "FACEBOOK_APP_SECRET", "FACEBOOK_PAGE_ID", "META_CONFIG_ID"],
  linkedin: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET", "LINKEDIN_PAGE_ID"],
  tiktok: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"],
};
const AppConfig = mongoose.model("DirectConfig", new mongoose.Schema({
  _id: String, encrypted: { type: String, select: false },
}));

export function callbackURL(provider) {
  return process.env[provider.toUpperCase() + "_REDIRECT_URI"] ||
    "http://127.0.0.1:" + (process.env.PORT || 5000) + "/api/v1/direct/" + provider + "/callback";
}

function configure(provider, values) {
  for (const name of fields[provider]) if (values[name]) process.env[name] = values[name];
  process.env[provider.toUpperCase() + "_REDIRECT_URI"] = callbackURL(provider);
}

export async function loadApps() {
  for (const provider of Object.keys(apps)) {
    const config = await AppConfig.findById(provider).select("+encrypted");
    try {
      configure(provider, config ? JSON.parse(decryptSecret(config.encrypted)) : {});
    } catch {
      console.error("Cannot decrypt " + provider + " app settings. Check TOKEN_ENCRYPTION_KEY.");
    }
  }
}

export async function saveApp(provider, values) {
  const allowed = fields[provider];
  const required = provider === "linkedin" ? 3 : 2;
  if (!values || allowed.slice(0, required).some(name => !values[name]) ||
      Object.entries(values).some(([name, value]) => !allowed.includes(name) ||
        typeof value !== "string" || value.length > 1024 || /\s/.test(value) ||
        (name.endsWith("_ID") && !name.includes("CLIENT") && !/^\d*$/.test(value))))
    throw new ApiError(400, "Check the app credentials and numeric Page IDs.");
  const encrypted = encryptSecret(JSON.stringify(values));
  await AppConfig.updateOne({ _id: provider }, { encrypted }, { upsert: true });
  configure(provider, values);
}

export async function saveConnections(provider, connections) {
  const settings = await Automation.findById("daily");
  if (settings?.profile || settings?.enabled) throw new ApiError(409, "Pause direct publishing first.");
  const update = { syncedAt: null, lastChecked: null, issue: "" };
  for (const [platform, account] of Object.entries(connections)) {
    if (!Object.hasOwn(adapters, platform) || !account?.id || !account.token || !account.name)
      throw new ApiError(409, "The platform did not return a usable account.");
    const oldId = settings?.accounts?.get(platform);
    if (oldId && oldId !== String(account.id))
      throw new ApiError(409, "This checklist belongs to a different " + platform + " account.");
    update["accounts." + platform] = String(account.id);
    update["names." + platform] = account.name;
    update["directTokens." + platform] = encryptSecret(JSON.stringify(account));
  }
  if (!Object.keys(connections).length) throw new ApiError(409, "No eligible account found.");
  await Automation.updateOne({ _id: "daily", enabled: { $ne: true }, profile: null }, { $set: update }, { upsert: !settings });
}

export async function directAccount(platform) {
  const settings = await Automation.findById("daily").select("+directTokens");
  const encrypted = settings?.directTokens?.get(platform);
  if (!encrypted || settings.profile) throw new ApiError(409, "Connect " + platform + " in Accounts.");
  let account = JSON.parse(decryptSecret(encrypted));
  if (account.expiresAt && new Date(account.expiresAt).getTime() <= Date.now() + 120000) {
    if (platform !== "tiktok" || !account.refreshToken)
      throw new ApiError(409, "Authorization expired. Reconnect " + platform + " in Accounts.");
    const refreshed = await tiktok.refresh(account.refreshToken);
    if (refreshed.id !== account.id) throw new ApiError(409, "TikTok account changed.");
    account = { ...account, ...refreshed };
    await Automation.updateOne({ _id: "daily", "directTokens.tiktok": encrypted },
      { $set: { "directTokens.tiktok": encryptSecret(JSON.stringify(account)) } });
  }
  return account;
}
