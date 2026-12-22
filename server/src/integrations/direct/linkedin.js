import { openAsBlob } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import ApiError from "../../utils/ApiError.js";

const oauth = "https://www.linkedin.com/oauth/v2/";
const api = "https://api.linkedin.com/rest/";
const scopes = ["r_organization_social", "w_organization_social"];
const version = () => process.env.LINKEDIN_VERSION || "202611";
const permalink = (id) => "https://www.linkedin.com/feed/update/" + id + "/";

function configured() {
  const env = process.env;
  return Boolean(
    env.LINKEDIN_CLIENT_ID &&
    env.LINKEDIN_CLIENT_SECRET &&
    env.LINKEDIN_REDIRECT_URI &&
    /^[1-9]\d*$/.test(env.LINKEDIN_PAGE_ID) &&
    /^\d{6}$/.test(version()),
  );
}

function authorize(state) {
  if (!configured())
    throw new ApiError(503, "Configure LinkedIn Page OAuth first.");
  return (
    oauth +
    "authorization?" +
    new URLSearchParams({
      response_type: "code",
      client_id: process.env.LINKEDIN_CLIENT_ID,
      redirect_uri: process.env.LINKEDIN_REDIRECT_URI,
      scope: scopes.join(" "),
      state,
    })
  );
}

// Never return provider error bodies, signed upload URLs or raw fetch errors.
async function request(url, options) {
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(30000),
    ...options,
  }).catch(() => {
    throw new ApiError(502, "LinkedIn request could not be confirmed.");
  });
  if (!response.ok) {
    const hint = [401, 403].includes(response.status)
      ? " Check Page permissions and reconnect."
      : "";
    throw new ApiError(
      response.status,
      "LinkedIn returned HTTP " + response.status + "." + hint,
    );
  }
  return response;
}

function json(response) {
  return response.json().catch(() => {
    throw new ApiError(502, "Invalid LinkedIn response.");
  });
}

function rest(token, path, body, signal = AbortSignal.timeout(20000)) {
  return request(api + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + token,
      "LinkedIn-Version": version(),
      "X-Restli-Protocol-Version": "2.0.0",
      ...(body && { "Content-Type": "application/json" }),
      ...(path.startsWith("posts?") && { "X-RestLi-Method": "FINDER" }),
    },
    body: body && JSON.stringify(body),
    signal,
  });
}

function author(account) {
  if (
    !account.token ||
    !configured() ||
    String(account.id) !== process.env.LINKEDIN_PAGE_ID
  )
    throw new ApiError(
      409,
      "Check the configured LinkedIn Page and reconnect.",
    );
  return "urn:li:organization:" + account.id;
}

async function readPage(account, start, count) {
  const query = new URLSearchParams({
    author: author(account),
    q: "author",
    viewContext: "READER",
    start,
    count,
    sortBy: "CREATED",
  });
  const result = await json(await rest(account.token, "posts?" + query));
  if (!Array.isArray(result?.elements))
    throw new ApiError(502, "Invalid LinkedIn Page history.");
  return result;
}

async function connect(code) {
  if (!configured() || !code)
    throw new ApiError(400, "LinkedIn authorization is incomplete.");
  const result = await json(
    await request(oauth + "accessToken", {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: process.env.LINKEDIN_REDIRECT_URI,
        client_id: process.env.LINKEDIN_CLIENT_ID,
        client_secret: process.env.LINKEDIN_CLIENT_SECRET,
      }),
    }),
  );
  const expiresAt = new Date(Date.now() + Number(result?.expires_in) * 1000);
  if (!result?.access_token || !(expiresAt > new Date()))
    throw new ApiError(502, "LinkedIn did not issue a valid access token.");
  if (
    result.scope &&
    scopes.some((s) => !result.scope.split(/[,\s]+/).includes(s))
  )
    throw new ApiError(
      403,
      "LinkedIn requires both Page reading and publishing permissions.",
    );
  const id = process.env.LINKEDIN_PAGE_ID;
  const account = {
    id,
    name: "LinkedIn Page " + id,
    token: result.access_token,
    expiresAt,
  };
  await readPage(account, 0, 1);
  return account;
}

async function history(account) {
  const posts = [];
  let start = 0;
  for (let page = 0; page < 50; page++) {
    const { elements, paging } = await readPage(account, start, 100);
    for (const item of elements) {
      if (
        item.author !== author(account) ||
        item.lifecycleState !== "PUBLISHED" ||
        item.distribution?.feedDistribution === "NONE" ||
        item.reshareContext ||
        !item.content?.media?.id?.startsWith("urn:li:video:")
      )
        continue;
      const caption = (item.commentary || "")
        .replace(/\{hashtag\|\\?[#＃]\|([^}]+)\}/gu, "#$1")
        .replace(/\\([\\|{}@[\]()<>#*_~])/g, "$1");
      posts.push({
        caption,
        timestamp: new Date(item.publishedAt ?? item.createdAt).toISOString(),
        permalink: permalink(item.id),
      });
    }
    // Finder pages may be short even when a next link is present.
    const next = paging?.links?.find((link) => link.rel === "next");
    if (!next) return posts;
    const offset = Number(new URL(next.href, api).searchParams.get("start"));
    if (!Number.isSafeInteger(offset) || offset <= start)
      throw new ApiError(502, "Invalid LinkedIn history pagination.");
    start = offset;
  }
  throw new ApiError(502, "LinkedIn history scan exceeded 50 pages.");
}

async function uploadVideo(account, file, signal) {
  const owner = author(account);
  const blob = await openAsBlob(file);
  const { value } = await json(
    await rest(
      account.token,
      "videos?action=initializeUpload",
      {
        initializeUploadRequest: {
          owner,
          fileSizeBytes: blob.size,
          uploadCaptions: false,
          uploadThumbnail: false,
        },
      },
      signal,
    ),
  );
  const { uploadInstructions, video, uploadToken } = value;
  if (!video?.startsWith("urn:li:video:") || !uploadInstructions?.length)
    throw Error();
  const uploadedPartIds = [];
  let offset = 0;
  for (const { uploadUrl, firstByte, lastByte } of uploadInstructions) {
    const url = new URL(uploadUrl);
    if (
      url.protocol !== "https:" ||
      !url.hostname.endsWith(".linkedin.com") ||
      firstByte !== offset ||
      !Number.isSafeInteger(lastByte) ||
      lastByte < firstByte
    )
      throw Error();
    // LinkedIn specifies inclusive byte ranges. Blob.slice clips the final part to EOF.
    const body = blob.slice(firstByte, lastByte + 1);
    const response = await request(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": "application/octet-stream" },
      body,
      signal,
    });
    const etag = response.headers.get("etag")?.replace(/^"|"$/g, "");
    if (!etag) throw Error();
    uploadedPartIds.push(etag);
    offset += body.size;
  }
  if (offset !== blob.size) throw Error();
  await rest(
    account.token,
    "videos?action=finalizeUpload",
    {
      finalizeUploadRequest: {
        video,
        uploadToken: uploadToken ?? "",
        uploadedPartIds,
      },
    },
    signal,
  );
  for (let attempt = 0; attempt < 20; attempt++) {
    if (attempt) await delay(5000, undefined, { signal });
    const asset = await json(
      await rest(
        account.token,
        "videos/" + encodeURIComponent(video),
        null,
        signal,
      ),
    );
    if (asset.owner && asset.owner !== owner) throw Error();
    if (asset.status === "AVAILABLE") return video;
    if (asset.status === "PROCESSING_FAILED") break;
  }
  throw new ApiError(
    502,
    "LinkedIn did not finish processing the video. No post was submitted.",
  );
}

async function publish(account, file, caption) {
  let submitted = false;
  try {
    const signal = AbortSignal.timeout(180000);
    const video = await uploadVideo(account, file, signal);
    const post = {
      author: author(account),
      // Escape LinkedIn little-text markup but retain ordinary hashtags.
      commentary: caption.replace(
        /[\\|{}@[\]()<>*_~]|#(?![\p{L}\p{N}_])/gu,
        "\\$&",
      ),
      visibility: "PUBLIC",
      distribution: {
        feedDistribution: "MAIN_FEED",
        targetEntities: [],
        thirdPartyDistributionChannels: [],
      },
      content: { media: { id: video } },
      lifecycleState: "PUBLISHED",
      isReshareDisabledByAuthor: false,
    };
    submitted = true;
    const result = await rest(account.token, "posts", post, signal);
    const id = result.headers.get("x-restli-id");
    if (result.status !== 201 || !/^urn:li:(share|ugcPost):\d+$/.test(id))
      throw Error();
    return { status: "published", publishedUrl: permalink(id) };
  } catch (error) {
    if (
      submitted &&
      !(
        error.statusCode >= 400 &&
        error.statusCode < 500 &&
        error.statusCode !== 408
      )
    )
      return {
        status: "review",
        errorMessage:
          "Check the LinkedIn Page before retrying. Publication could not be confirmed.",
      };
    return {
      status: "failed",
      errorMessage:
        error instanceof ApiError
          ? error.message
          : "LinkedIn video upload failed before publication.",
    };
  }
}

export const linkedin = { configured, authorize, connect, history, publish };
