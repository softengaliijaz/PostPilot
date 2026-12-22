import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import { linkedin } from "./linkedin.js";

const account = { id: "42", token: "mock-token" };
const owner = "urn:li:organization:42";
const video = "urn:li:video:media";
const file = fileURLToPath(new URL("../../../package.json", import.meta.url));
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubEnv("LINKEDIN_CLIENT_ID", "client");
  vi.stubEnv("LINKEDIN_CLIENT_SECRET", "private-app-value");
  vi.stubEnv("LINKEDIN_PAGE_ID", "42");
  vi.stubEnv("LINKEDIN_REDIRECT_URI", "https://example.org/callback");
  vi.stubEnv("LINKEDIN_VERSION", "202611");
  vi.stubGlobal("fetch", fetchMock.mockReset());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("LinkedIn organization integration", () => {
  it("exchanges a grant and verifies the configured Page before saving the token", async () => {
    const url = new URL(linkedin.authorize("test-state"));
    expect(url.searchParams.get("scope")).toBe("r_organization_social w_organization_social");
    expect(url.searchParams.get("state")).toBe("test-state");
    expect(url.href).not.toContain("private-app-value");
    fetchMock.mockResolvedValueOnce(Response.json({ access_token: account.token, expires_in: 1200 }))
      .mockResolvedValueOnce(Response.json({ elements: [] }));
    const linked = await linkedin.connect("mock-grant");
    expect(linked).toMatchObject({ ...account, name: "LinkedIn Page 42" });
    expect(linked.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(fetchMock.mock.calls[0][1].body.get("code")).toBe("mock-grant");
    const [finder, opts] = fetchMock.mock.calls[1];
    expect(new URL(finder).searchParams.get("author")).toBe(owner);
    expect(opts.headers).toMatchObject({ Authorization: "Bearer mock-token", "LinkedIn-Version": "202611" });
  });

  it("rejects a changed target and does not expose provider error text", async () => {
    await expect(linkedin.history({ ...account, id: "43" })).rejects.toMatchObject({ statusCode: 409 });
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce(new Response("private-app-value", { status: 403 }));
    await expect(linkedin.connect("mock-grant")).rejects.toThrow(/^LinkedIn returned HTTP 403\. Check Page permissions and reconnect\.$/);
  });

  it("follows the next offset on short pages and imports only published Page videos", async () => {
    const item = {
      id: "urn:li:share:2", author: owner, publishedAt: 1000, lifecycleState: "PUBLISHED",
      commentary: "Try \\(this\\) {hashtag|\\#|Coding}", content: { media: { id: video } },
    };
    fetchMock.mockResolvedValueOnce(Response.json({
      elements: [{ ...item, lifecycleState: "DRAFT" }, { ...item, content: {} }],
      paging: { links: [{ rel: "next", href: "/rest/posts?start=12" }] },
    })).mockResolvedValueOnce(Response.json({ elements: [item] }));
    expect(await linkedin.history(account)).toEqual([{
      caption: "Try (this) #Coding", timestamp: "1970-01-01T00:00:01.000Z",
      permalink: "https://www.linkedin.com/feed/update/urn:li:share:2/",
    }]);
    expect(new URL(fetchMock.mock.calls[1][0]).searchParams.get("start")).toBe("12");
  });

  async function stagedVideo() {
    const bytes = await readFile(file);
    const uploadUrl = "https://www.linkedin.com/dms-uploads/test";
    fetchMock.mockResolvedValueOnce(Response.json({ value: {
      video, uploadToken: "session", uploadInstructions: [
        { uploadUrl, firstByte: 0, lastByte: 3 },
        { uploadUrl, firstByte: 4, lastByte: bytes.length - 1 },
      ],
    } })).mockResolvedValueOnce(new Response(null, { headers: { etag: '"one"' } }))
      .mockResolvedValueOnce(new Response(null, { headers: { etag: "two" } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(Response.json({ status: "AVAILABLE", owner }));
    return bytes;
  }

  it("uploads inclusive parts, finalizes ETags in order, and requires a confirmed post ID", async () => {
    const bytes = await stagedVideo();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 201, headers: { "x-restli-id": "urn:li:ugcPost:12" } }));
    const result = await linkedin.publish(account, file, "Try (this) #Coding");
    expect(result).toEqual({ status: "published", publishedUrl: "https://www.linkedin.com/feed/update/urn:li:ugcPost:12/" });
    const [, first, second, finalize, , publish] = fetchMock.mock.calls;
    expect(first[1].headers.Authorization).toBeUndefined();
    expect(Buffer.from(await first[1].body.arrayBuffer())).toEqual(bytes.subarray(0, 4));
    expect(Buffer.from(await second[1].body.arrayBuffer())).toEqual(bytes.subarray(4));
    expect(JSON.parse(finalize[1].body).finalizeUploadRequest).toEqual({
      video, uploadToken: "session", uploadedPartIds: ["one", "two"],
    });
    expect(JSON.parse(publish[1].body)).toMatchObject({
      author: owner, commentary: "Try \\(this\\) #Coding", content: { media: { id: video } },
    });
  });

  it("flags a lost post response for review and never resends it", async () => {
    await stagedVideo();
    fetchMock.mockRejectedValueOnce(new Error("secret from provider"));
    const result = await linkedin.publish(account, file, "Caption");
    expect(result.status).toBe("review");
    expect(result.errorMessage).not.toContain("secret");
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });
});
