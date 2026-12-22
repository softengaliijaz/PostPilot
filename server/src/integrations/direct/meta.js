import { openAsBlob } from "node:fs";
import { basename } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import ApiError from "../../utils/ApiError.js";

const scopes = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "instagram_basic",
  "instagram_content_publish",
];
const version = () => process.env.FACEBOOK_GRAPH_VERSION || "v27.0";
const endpoint = (path, video = false) =>
  "https://" +
  (video ? "graph-video" : "graph") +
  ".facebook.com/" +
  version() +
  "/" +
  path;

function configured() {
  const { FACEBOOK_APP_ID, FACEBOOK_APP_SECRET, META_REDIRECT_URI } =
    process.env;
  return Boolean(FACEBOOK_APP_ID && FACEBOOK_APP_SECRET && META_REDIRECT_URI);
}

function requireConfig() {
  if (!configured())
    throw new ApiError(
      503,
      "Configure the Meta app and callback address first.",
    );
}

function authorize(state) {
  requireConfig();
  const query = new URLSearchParams({
    client_id: process.env.FACEBOOK_APP_ID,
    redirect_uri: process.env.META_REDIRECT_URI,
    response_type: "code",
    state,
  });
  // A Facebook Login for Business configuration supplies its own permissions.
  if (process.env.META_CONFIG_ID)
    query.set("config_id", process.env.META_CONFIG_ID);
  else query.set("scope", scopes.join(","));
  return "https://www.facebook.com/" + version() + "/dialog/oauth?" + query;
}

async function request(url, { token, body, headers, timeout = 15000 } = {}) {
  let response, result;
  try {
    response = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: {
        ...(token && { Authorization: "Bearer " + token }),
        ...headers,
      },
      body,
      redirect: "error",
      signal: AbortSignal.timeout(timeout),
    });
    result = await response.json();
  } catch {
    // Network errors can contain URLs with OAuth credentials.
    throw new ApiError(502, "Meta did not return a valid response.");
  }
  if (!response.ok || result?.error || result?.success === false) {
    const code = Number(result?.error?.code);
    const message =
      code === 190
        ? "Meta access expired. Reconnect your Page."
        : "Meta rejected the request. Check Page permissions and media requirements.";
    const status =
      response.status === 429 ? 429 : response.status >= 500 ? 502 : 400;
    throw new ApiError(status, message);
  }
  if (!result || typeof result !== "object")
    throw new ApiError(502, "Invalid Meta response.");
  return result;
}

async function list(edge, fields, token) {
  const query = new URLSearchParams({ fields, limit: "100" });
  const items = [];
  for (let page = 0; page < 50; page++) {
    const result = await request(endpoint(edge) + "?" + query, { token });
    if (!Array.isArray(result.data))
      throw new ApiError(502, "Invalid Meta account or media list.");
    items.push(...result.data);
    if (!result.paging?.next) return items;
    // Never send a token to an arbitrary next URL returned in a response.
    const cursor = result.paging.cursors?.after;
    if (!cursor || cursor === query.get("after")) break;
    query.set("after", cursor);
  }
  throw new ApiError(502, "Could not read the complete Meta list.");
}

async function exchange(params) {
  const query = new URLSearchParams({
    client_id: process.env.FACEBOOK_APP_ID,
    client_secret: process.env.FACEBOOK_APP_SECRET,
    ...params,
  });
  const result = await request(endpoint("oauth/access_token") + "?" + query);
  if (!result.access_token)
    throw new ApiError(502, "Meta did not issue an access token.");
  return result.access_token;
}

async function connect(code) {
  requireConfig();
  const shortToken = await exchange({
    code,
    redirect_uri: process.env.META_REDIRECT_URI,
  });
  const userToken = await exchange({
    grant_type: "fb_exchange_token",
    fb_exchange_token: shortToken,
  });
  const fields = "id,name,tasks,access_token";
  let pages;
  try {
    pages = await list(
      "me/accounts",
      fields + ",instagram_business_account{id,username}",
      userToken,
    );
  } catch (error) {
    if (error.statusCode !== 400) throw error;
    // The owner can grant Page access without permitting Instagram discovery.
    pages = await list("me/accounts", fields, userToken);
  }
  const pageId = process.env.FACEBOOK_PAGE_ID;
  const eligible = pages.filter(
    (page) =>
      (!pageId || page.id === pageId) &&
      page.access_token &&
      page.tasks?.some(
        (task) =>
          task === "CREATE_CONTENT" || task === "PROFILE_PLUS_CREATE_CONTENT",
      ),
  );
  if (!eligible.length) {
    throw new ApiError(
      409,
      "Choose a Facebook Page with content creation access.",
    );
  }
  if (eligible.length > 1)
    throw new ApiError(
      409,
      "Set FACEBOOK_PAGE_ID to select one eligible Page.",
    );
  const [page] = eligible;
  const ig = page.instagram_business_account;
  // Page tokens derived from long-lived user tokens have no fixed expiration date.
  const auth = { token: page.access_token, expiresAt: null };
  return {
    facebook: { id: page.id, name: page.name, ...auth },
    ...(ig?.id && {
      instagram: { id: ig.id, name: ig.username || ig.id, ...auth },
    }),
  };
}

async function facebookHistory({ id, token }) {
  const posts = await list(
    id + "/published_posts",
    "message,created_time,permalink_url",
    token,
  );
  const reels = await list(
    id + "/video_reels",
    "id,description,created_time",
    token,
  );
  return [
    ...posts.map((post) => ({
      caption: post.message,
      timestamp: post.created_time,
      permalink: post.permalink_url,
    })),
    ...reels.map((reel) => ({
      caption: reel.description,
      timestamp: reel.created_time,
      permalink: "https://www.facebook.com/reel/" + reel.id,
    })),
  ].filter((item) => item.caption);
}

async function instagramHistory({ id, token }) {
  const media = await list(id + "/media", "caption,timestamp,permalink", token);
  return media
    .filter((item) => item.caption)
    .map(({ caption, timestamp, permalink }) => ({
      caption,
      timestamp,
      permalink,
    }));
}

const failed = (errorMessage) => ({ status: "failed", errorMessage });
const review = (platform) => ({
  status: "review",
  errorMessage:
    platform + " publication unconfirmed. Check the account before retrying.",
});

async function publishFacebook({ id, token }, file, caption) {
  let submitted = false;
  let accepted = false;
  try {
    // Use the Page video endpoint because the library includes videos over 90 seconds.
    const form = new FormData();
    form.set("description", caption);
    form.set("published", "true");
    form.set(
      "source",
      await openAsBlob(file, { type: "video/mp4" }),
      basename(file),
    );
    submitted = true;
    const video = await request(endpoint(id + "/videos", true), {
      token,
      body: form,
      timeout: 180000,
    });
    if (!video.id) return review("Facebook");
    accepted = true;
    for (let i = 0; i < 5; i++) {
      if (i) await wait(30000);
      const { status } = await request(endpoint(video.id + "?fields=status"), {
        token,
      });
      const phase = status?.publishing_phase;
      if (phase?.publish_status === "published") {
        return {
          status: "published",
          publishedUrl: "https://www.facebook.com/watch/?v=" + video.id,
        };
      }
      if (
        ["error", "upload_failed", "expired"].includes(status?.video_status) ||
        phase?.status === "error" ||
        phase?.publish_status === "error"
      ) {
        return failed("Facebook video processing failed.");
      }
    }
    return review("Facebook");
  } catch (error) {
    if (!submitted) return failed("Could not read the local video.");
    if (!accepted && error instanceof ApiError && error.statusCode < 500)
      return failed(error.message);
    return review("Facebook");
  }
}

async function publishInstagram({ id, token }, file, caption) {
  let submitted = false;
  try {
    const video = await openAsBlob(file, { type: "video/mp4" });
    const container = await request(endpoint(id + "/media"), {
      token,
      body: new URLSearchParams({
        media_type: "REELS",
        upload_type: "resumable",
        caption,
      }),
    });
    if (!/^\d+$/.test(container.id))
      return failed("Instagram did not create a video container.");
    const uploaded = await request(
      "https://rupload.facebook.com/ig-api-upload/" +
        version() +
        "/" +
        container.id,
      {
        headers: {
          Authorization: "OAuth " + token,
          "Content-Type": "application/octet-stream",
          offset: "0",
          file_size: String(video.size),
        },
        body: video,
        timeout: 180000,
      },
    );
    if (!uploaded.success)
      return failed("Instagram did not accept the video upload.");
    for (let i = 0; i < 5; i++) {
      if (i) await wait(60000);
      const { status_code } = await request(
        endpoint(container.id + "?fields=status_code"),
        { token },
      );
      if (status_code === "PUBLISHED") return { status: "published" };
      if (["ERROR", "EXPIRED"].includes(status_code))
        return failed("Instagram video processing failed.");
      if (status_code !== "FINISHED") continue;
      submitted = true;
      const result = await request(endpoint(id + "/media_publish"), {
        token,
        body: new URLSearchParams({ creation_id: container.id }),
      });
      if (!result.id) return review("Instagram");
      const media = await request(endpoint(result.id + "?fields=permalink"), {
        token,
      }).catch(() => ({}));
      return { status: "published", publishedUrl: media.permalink || "" };
    }
    return failed("Instagram video processing timed out before publishing.");
  } catch (error) {
    if (submitted) return review("Instagram");
    return failed(
      error instanceof ApiError
        ? error.message
        : "Could not read the local video.",
    );
  }
}

export const meta = { configured, authorize, connect };
export const facebook = { history: facebookHistory, publish: publishFacebook };
export const instagram = {
  history: instagramHistory,
  publish: publishInstagram,
};
