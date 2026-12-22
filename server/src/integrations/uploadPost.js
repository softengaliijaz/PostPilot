import { openAsBlob } from "node:fs";
import path from "node:path";
import { platforms } from "../services/library.service.js";
import ApiError from "../utils/ApiError.js";

async function request(key, endpoint, form, requestId) {
  const headers = { Authorization: "Apikey " + key };
  if (requestId) headers["Idempotency-Key"] = requestId;
  const response = await fetch("https://api.upload-post.com/api/" + endpoint, {
    method: form ? "POST" : "GET",
    headers,
    body: form,
    redirect: "error",
    signal: AbortSignal.timeout(form ? 180000 : 20000),
  });
  if (!response.ok)
    throw new ApiError(
      response.status,
      "Upload-Post returned HTTP " + response.status,
    );
  return response.json();
}

export async function findProfile(key, requested) {
  const listing = await request(key, "uploadposts/users").catch(() => {
    throw new ApiError(502, "Cannot list Upload-Post profiles. Check your API key and internet connection.");
  });
  const profiles = listing.profiles || [];
  if (!profiles.length) throw new ApiError(409, "Create a profile under Manage Users in Upload-Post first.");
  const chosen = requested
    ? profiles.find(p => p.username === requested)
    : profiles.length === 1 && profiles[0];
  if (!chosen?.username)
    throw new ApiError(409, "Enter the exact profile username under Advanced in addition to the API key.");
  return {
    profile: chosen.username,
    freePlan: ["default", "free"].includes(String(listing.plan).toLowerCase()),
  };
}

async function resolvePage(key, profile, platform, expectedId) {
  const query = new URLSearchParams({ profile_username: profile });
  const result = await request(key, "uploadposts/users/" + platform + "-page?" + query)
    .catch(() => { throw new ApiError(502, "Could not verify the " + platform + " Page. Check Page permissions in Upload-Post."); });
  const normalize = id => String(id || "").replace(/^urn:li:organization:/, "");
  const pinned = normalize(result.selected_page_id);
  const pages = result.pages || [];
  if (expectedId && pinned && expectedId !== pinned)
    throw new ApiError(409, "The pinned " + platform + " Page differs from your saved destination. Check Manage Users.");
  const id = pinned || (pages.length === 1 ? normalize(pages[0].id) : "");
  const page = pages.find(item => normalize(item.id) === id);
  if (!page || !/^\d+$/.test(id) || (expectedId && expectedId !== id))
    throw new ApiError(409, "Select the intended " + platform + " Page in Upload-Post under Manage Users, then scan again.");
  return { id, name: page.name || id };
}

export async function inspectProfile(key, profile, settings) {
  const result = await request(
    key,
    "uploadposts/users/" + encodeURIComponent(profile),
  ).catch(() => {
    throw new ApiError(
      502,
      "Cannot verify the Upload-Post profile. Check your key, username and connection.",
    );
  });
  const linked = result.profile?.social_accounts;
  const accounts = {},
    names = {};
  for (const p of platforms) {
    const account = linked?.[p];
    const id = typeof account === "string" ? account : account?.username;
    if (!id || account?.reauth_required)
      throw new ApiError(
        409,
        "Connect " + p + " in your Upload-Post profile first.",
      );
    accounts[p] = String(id);
    names[p] = String(account.handle || account.display_name || id);
  }
  const facebook = await resolvePage(key, profile, "facebook", settings.facebookPage);
  const linkedin = await resolvePage(key, profile, "linkedin", settings.linkedinPage);
  names.facebook = facebook.name;
  names.linkedin = linkedin.name;
  return { accounts, names, facebookPage: facebook.id, linkedinPage: linkedin.id };
}

export async function submitVideo(
  key,
  profile,
  file,
  platform,
  caption,
  requestId,
  linkedinPage,
  facebookPage,
) {
  const form = new FormData();
  form.set("user", profile);
  form.set("platform[]", platform);
  form.set("title", caption);
  if (platform === "linkedin")
    form.set("target_linkedin_page_id", linkedinPage);
  if (platform === "facebook") form.set("facebook_page_id", facebookPage);
  form.set("async_upload", "true");
  form.set("request_id", requestId);
  form.set(
    "video",
    await openAsBlob(file, { type: "video/mp4" }),
    path.basename(file),
  );
  return request(key, "upload", form, requestId);
}

export function checkVideo(key, requestId) {
  return request(
    key,
    "uploadposts/status?request_id=" + encodeURIComponent(requestId),
  );
}

export function outcome(response, platform) {
  const results = response.results;
  const result = Array.isArray(results)
    ? results.find((item) => item.platform === platform)
    : results?.[platform];
  if (
    result?.fallback_to_inbox ||
    result?.is_draft ||
    result?.post_url?.includes("Inbox")
  ) {
    return {
      status: "review",
      errorMessage: "Delivered to drafts. Check the platform inbox.",
    };
  }
  if (result?.skipped || result?.status === "skipped")
    return {
      status: "failed",
      errorMessage: "Platform disconnected or skipped.",
    };
  if (["pending", "queued", "processing", "in_progress"].includes(result?.status))
    return null;
  if (["failed", "retryable"].includes(result?.status))
    return {
      status: "failed",
      errorMessage: "Upload failed. Check the request in Upload-Post.",
    };
  if (result?.success === true) {
    return {
      status: "published",
      publishedUrl: /^https:\/\//i.test(result.post_url) ? result.post_url : "",
      errorMessage: "",
    };
  }
  if (result?.success === false || response.status === "failed") {
    return {
      status: "failed",
      errorMessage: "Upload failed. Check the request in Upload-Post.",
    };
  }
  return null;
}

export async function readHistory(key, profile, platform, linkedinPage) {
  const query = new URLSearchParams({ user: profile, platform, limit: "100" });
  if (platform === "linkedin") query.set("page_urn", linkedinPage);
  const items = [];
  for (let page = 0; page < 50; page++) {
    const result = await request(key, "uploadposts/media?" + query);
    if (!Array.isArray(result.media) || result.success === false)
      throw Error("Invalid history");
    items.push(...result.media);
    if (!result.pagination?.has_more || platform === "linkedin") return items;
    const next = result.pagination.next_cursor;
    if (!next || next === query.get("cursor"))
      throw Error("Missing history cursor");
    query.set("cursor", next);
  }
  throw Error("History limit reached");
}
