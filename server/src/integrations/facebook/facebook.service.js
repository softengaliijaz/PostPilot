import crypto from "node:crypto";
import SocialAccount from "../../models/SocialAccount.js";
import PublishingLog from "../../models/PublishingLog.js";
import ApiError from "../../utils/ApiError.js";
import { decryptSecret, encryptSecret } from "../../utils/tokenEncryption.js";

function graphBase() {
  return `https://graph.facebook.com/${process.env.FACEBOOK_GRAPH_VERSION || "v27.0"}`;
}

function oauthBase() {
  return `https://www.facebook.com/${process.env.FACEBOOK_GRAPH_VERSION || "v27.0"}/dialog/oauth`;
}

export function isFacebookConfigured() {
  return Boolean(
    process.env.FACEBOOK_APP_ID &&
    process.env.FACEBOOK_APP_SECRET &&
    process.env.FACEBOOK_REDIRECT_URI &&
    process.env.TOKEN_ENCRYPTION_KEY,
  );
}

export function createOAuthState() {
  const nonce = crypto.randomBytes(32).toString("base64url");
  const timestamp = Date.now();
  const state = `${nonce}.${timestamp}`;
  const signature = crypto
    .createHmac(
      "sha256",
      process.env.FACEBOOK_APP_SECRET || "phase2-not-configured",
    )
    .update(state)
    .digest("base64url");
  return { state: `${state}.${signature}`, nonce };
}

export function validateOAuthState(state, cookieState) {
  if (!state || !cookieState || state !== cookieState) return false;
  const parts = state.split(".");
  if (parts.length !== 3) return false;
  const unsigned = `${parts[0]}.${parts[1]}`;
  const signature = crypto
    .createHmac(
      "sha256",
      process.env.FACEBOOK_APP_SECRET || "phase2-not-configured",
    )
    .update(unsigned)
    .digest("base64url");
  const age = Date.now() - Number(parts[1]);
  if (signature.length !== parts[2].length) return false;
  return (
    crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(parts[2])) &&
    age >= 0 &&
    age <= 10 * 60 * 1000
  );
}

export function getAuthorizationUrl(state) {
  if (!isFacebookConfigured())
    throw new ApiError(503, "Facebook integration is not configured");
  const params = new URLSearchParams({
    client_id: process.env.FACEBOOK_APP_ID,
    redirect_uri: process.env.FACEBOOK_REDIRECT_URI,
    state,
    scope:
      process.env.FACEBOOK_SCOPES || "pages_manage_posts,pages_read_engagement",
    response_type: "code",
  });
  return `${oauthBase()}?${params.toString()}`;
}

async function graphRequest(url, options) {
  const response = await fetch(url, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.error) {
    const message =
      payload.error?.message || `Facebook request failed (${response.status})`;
    throw new ApiError(response.status === 429 ? 429 : 502, message);
  }
  return payload;
}

export async function connectFromCode(code) {
  if (!isFacebookConfigured())
    throw new ApiError(503, "Facebook integration is not configured");
  const shortParams = new URLSearchParams({
    client_id: process.env.FACEBOOK_APP_ID,
    client_secret: process.env.FACEBOOK_APP_SECRET,
    redirect_uri: process.env.FACEBOOK_REDIRECT_URI,
    code,
  });
  const shortToken = await graphRequest(
    `${graphBase()}/oauth/access_token?${shortParams}`,
  );

  const longParams = new URLSearchParams({
    grant_type: "fb_exchange_token",
    client_id: process.env.FACEBOOK_APP_ID,
    client_secret: process.env.FACEBOOK_APP_SECRET,
    fb_exchange_token: shortToken.access_token,
  });
  const longToken = await graphRequest(
    `${graphBase()}/oauth/access_token?${longParams}`,
  );

  const pages = await graphRequest(
    `${graphBase()}/me/accounts?${new URLSearchParams({
      access_token: longToken.access_token,
      fields: "id,name,category,tasks,access_token",
    })}`,
  );

  const accounts = [];
  for (const page of pages.data || []) {
    if (!page.access_token) continue;
    const account = await SocialAccount.findOneAndUpdate(
      { platform: "facebook", platformAccountId: page.id },
      {
        platform: "facebook",
        accountName: page.name,
        platformAccountId: page.id,
        accountType: page.category || "Page",
        connectionStatus: "connected",
        accessTokenEncrypted: encryptSecret(page.access_token),
        permissions: ["pages_manage_posts", "pages_read_engagement"],
        metadata: { tasks: page.tasks || [] },
      },
      { upsert: true, new: true, runValidators: true },
    );
    accounts.push(account);
  }

  await SocialAccount.updateMany(
    {
      platform: "facebook",
      platformAccountId: {
        $nin: accounts.map((account) => account.platformAccountId),
      },
    },
    { connectionStatus: "disconnected" },
  );
  return accounts;
}

export async function publishFacebookPost(post) {
  if (!post.selectedPlatforms?.includes("facebook")) {
    throw new ApiError(400, "Facebook is not selected for this post");
  }
  const accountIds = post.selectedAccounts || [];
  const account = accountIds.length
    ? await SocialAccount.findOne({
        _id: { $in: accountIds },
        platform: "facebook",
        connectionStatus: "connected",
      }).select("+accessTokenEncrypted")
    : await SocialAccount.findOne({
        platform: "facebook",
        connectionStatus: "connected",
      }).select("+accessTokenEncrypted");
  if (!account)
    throw new ApiError(409, "No connected Facebook Page is available");

  let pageToken;
  try {
    pageToken = decryptSecret(account.accessTokenEncrypted);
  } catch {
    throw new ApiError(500, "The Facebook Page credential cannot be decrypted");
  }

  let result;
  try {
    result = await graphRequest(
      `${graphBase()}/${account.platformAccountId}/feed`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: post.caption || "",
          access_token: pageToken,
        }),
      },
    );
  } catch (error) {
    await PublishingLog.findOneAndUpdate(
      { postId: post._id, platform: "facebook", socialAccountId: account._id },
      {
        postId: post._id,
        socialAccountId: account._id,
        platform: "facebook",
        status: "failed",
        errorMessage: error.message,
        attemptedAt: new Date(),
      },
      { upsert: true, new: true },
    );
    throw error;
  }

  await PublishingLog.findOneAndUpdate(
    { postId: post._id, platform: "facebook", socialAccountId: account._id },
    {
      postId: post._id,
      socialAccountId: account._id,
      platform: "facebook",
      status: "published",
      errorMessage: "",
      publishedUrl: `https://www.facebook.com/${result.id}`,
      attemptedAt: new Date(),
    },
    { upsert: true, new: true },
  );
  return { account, result };
}
