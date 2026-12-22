import { createHash } from "node:crypto";
import { openAsBlob } from "node:fs";
import ApiError from "../../utils/ApiError.js";

const base = "https://open.tiktokapis.com/v2/";
const scopes = ["user.info.basic", "video.list", "video.upload"];

async function call(endpoint, token, data) {
  const response = await fetch(base + endpoint, {
    method: data ? "POST" : "GET",
    headers: token
      ? { Authorization: "Bearer " + token, "Content-Type": "application/json" }
      : {},
    body: token ? JSON.stringify(data) : data,
    signal: AbortSignal.timeout(30000),
    redirect: "error",
  });
  const json = await response.json();
  if (!response.ok || (json.error && json.error.code !== "ok"))
    throw new ApiError(
      502,
      "TikTok rejected the request. Check app permissions and reconnect.",
    );
  return json.data || json;
}

async function credentials(grant) {
  const result = await call(
    "oauth/token/",
    null,
    new URLSearchParams({
      client_key: process.env.TIKTOK_CLIENT_KEY,
      client_secret: process.env.TIKTOK_CLIENT_SECRET,
      ...grant,
    }),
  );
  if (
    !result.open_id ||
    !result.access_token ||
    !result.refresh_token ||
    !scopes.every((scope) => result.scope?.split(",").includes(scope))
  )
    throw new ApiError(
      409,
      "TikTok needs account, public video list and draft upload access.",
    );
  return {
    id: result.open_id,
    token: result.access_token,
    refreshToken: result.refresh_token,
    expiresAt: Date.now() + Number(result.expires_in) * 1000,
  };
}

export const tiktok = {
  configured: () =>
    Boolean(
      process.env.TIKTOK_CLIENT_KEY &&
      process.env.TIKTOK_CLIENT_SECRET &&
      process.env.TIKTOK_REDIRECT_URI,
    ),
  authorize(state, verifier) {
    const params = new URLSearchParams({
      client_key: process.env.TIKTOK_CLIENT_KEY,
      redirect_uri: process.env.TIKTOK_REDIRECT_URI,
      scope: scopes.join(","),
      response_type: "code",
      state,
      code_challenge: createHash("sha256").update(verifier).digest("hex"),
      code_challenge_method: "S256",
    });
    return "https://www.tiktok.com/v2/auth/authorize/?" + params;
  },
  async connect(code, verifier) {
    const auth = await credentials({
      grant_type: "authorization_code",
      code,
      redirect_uri: process.env.TIKTOK_REDIRECT_URI,
      code_verifier: verifier,
    });
    const { user } = await call(
      "user/info/?fields=open_id,display_name",
      auth.token,
    );
    if (user?.open_id !== auth.id)
      throw new ApiError(409, "Could not verify TikTok account.");
    return { ...auth, name: user.display_name || auth.id };
  },
  refresh: (refresh_token) =>
    credentials({ grant_type: "refresh_token", refresh_token }),
  async history({ token }) {
    const posts = [];
    let cursor;
    for (let i = 0; i < 100; i++) {
      const page = await call(
        "video/list/?fields=id,video_description,share_url,create_time",
        token,
        { cursor, max_count: 20 },
      );
      if (!Array.isArray(page.videos))
        throw new Error("Incomplete TikTok history");
      for (const video of page.videos)
        posts.push({
          caption: video.video_description,
          permalink: video.share_url,
          timestamp: new Date(video.create_time * 1000).toISOString(),
        });
      if (!page.has_more) return posts;
      if (!page.cursor || page.cursor === cursor) break;
      cursor = page.cursor;
    }
    throw new ApiError(409, "TikTok history is incomplete.");
  },
  async draft({ token }, file) {
    const video = await openAsBlob(file, { type: "video/mp4" });
    const size = Math.min(video.size, 10 * 1024 * 1024);
    const chunks = Math.floor(video.size / size);
    const init = await call("post/publish/inbox/video/init/", token, {
      source_info: {
        source: "FILE_UPLOAD",
        video_size: video.size,
        chunk_size: size,
        total_chunk_count: chunks,
      },
    });
    if (!init.publish_id || new URL(init.upload_url).protocol !== "https:")
      throw Error("Missing upload URL");
    for (let i = 0; i < chunks; i++) {
      const start = i * size;
      const end = i === chunks - 1 ? video.size : start + size;
      const result = await fetch(init.upload_url, {
        method: "PUT",
        headers: {
          "Content-Type": "video/mp4",
          "Content-Range":
            "bytes " + start + "-" + (end - 1) + "/" + video.size,
        },
        body: video.slice(start, end),
        signal: AbortSignal.timeout(120000),
        redirect: "error",
      });
      if (!result.ok) throw Error("TikTok draft transfer failed");
    }
    return init.publish_id;
  },
};
