import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { meta, facebook, instagram } from "./meta.js";

vi.mock("node:fs", () => ({ openAsBlob: async () => new Blob(["mp4"]) }));
vi.mock("node:timers/promises", () => ({ setTimeout: async () => {} }));

const page = {
  id: "231",
  name: "Example",
  access_token: "page-token",
  tasks: ["CREATE_CONTENT"],
};
const account = { id: "231", token: "page-token" };
const tokens = [{ access_token: "short" }, { access_token: "long" }];
function respond(...items) {
  for (const result of items) {
    fetch.mockResolvedValueOnce(Response.json(result));
  }
}

beforeEach(() => {
  vi.stubEnv("FACEBOOK_APP_ID", "123");
  vi.stubEnv("FACEBOOK_APP_SECRET", "secret");
  vi.stubEnv("META_REDIRECT_URI", "http://localhost/meta/callback");
  vi.stubEnv("META_CONFIG_ID", "");
  vi.stubEnv("FACEBOOK_PAGE_ID", "");
  vi.stubEnv("FACEBOOK_GRAPH_VERSION", "v27.0");
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Direct Meta connection", () => {
  it("keeps secrets on the server and supports Business Login configuration", () => {
    expect(meta.configured()).toBe(true);
    const url = new URL(meta.authorize("state"));
    expect(url.searchParams.get("scope")).toContain(
      "instagram_content_publish",
    );
    expect(url.searchParams.get("state")).toBe("state");
    expect(url.href).not.toContain("secret");
    vi.stubEnv("META_CONFIG_ID", "999");
    expect(new URL(meta.authorize("abc")).searchParams.get("config_id")).toBe(
      "999",
    );
    vi.stubEnv("FACEBOOK_APP_SECRET", "");
    expect(meta.configured()).toBe(false);
    expect(() => meta.authorize("abc")).toThrow("Configure");
  });

  it("selects a pinned Page and its linked professional account across pages", async () => {
    vi.stubEnv("FACEBOOK_PAGE_ID", page.id);
    respond(
      ...tokens,
      {
        data: [{ ...page, id: "999" }],
        paging: { next: "https://example.org", cursors: { after: "p2" } },
      },
      {
        data: [
          {
            ...page,
            instagram_business_account: { id: "456", username: "example" },
          },
        ],
      },
    );
    const accounts = await meta.connect("code");
    expect(accounts.facebook).toMatchObject(account);
    expect(accounts.instagram).toMatchObject({
      id: "456",
      name: "example",
      token: account.token,
    });
    expect(fetch.mock.calls[3][0]).toMatch(
      /^https:\/\/graph\.facebook\.com\/.+after=p2/,
    );
  });

  it("supports a Page without Instagram and rejects ambiguous Page selection", async () => {
    respond(...tokens, { error: { code: 100 } }, { data: [page] });
    expect(await meta.connect("code")).toEqual({
      facebook: { ...account, name: page.name, expiresAt: null },
    });
    respond(...tokens, { data: [page, { ...page, id: "444" }] });
    await expect(meta.connect("code")).rejects.toThrow("FACEBOOK_PAGE_ID");
  });

  it("reads Page posts, reels and Instagram history, withholding upstream errors", async () => {
    respond(
      { data: [{ message: "Page" }] },
      { data: [{ id: "8", description: "Reel" }] },
      { data: [{ caption: "IG" }] },
      { error: { code: 190, message: "secret" } },
    );
    expect(
      (await facebook.history(account)).map((item) => item.caption),
    ).toEqual(["Page", "Reel"]);
    expect(await instagram.history(account)).toMatchObject([{ caption: "IG" }]);
    await expect(instagram.history(account)).rejects.toThrow(
      "Meta access expired. Reconnect your Page.",
    );
  });
});

describe("Direct video delivery", () => {
  it("streams the local Page video and checks publication after processing", async () => {
    respond(
      { id: "10" },
      { status: { video_status: "processing" } },
      { status: { publishing_phase: { publish_status: "published" } } },
    );
    expect(
      (await facebook.publish(account, "test.mp4", "My video")).status,
    ).toBe("published");
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("https://graph-video.facebook.com/v27.0/231/videos");
    expect(options.body.get("description")).toBe("My video");
    expect(options.body.get("source").size).toBe(3);
  });

  it("uploads bytes to Meta and waits for Instagram container readiness", async () => {
    respond(
      { id: "55" },
      { success: true },
      { status_code: "IN_PROGRESS" },
      { status_code: "FINISHED" },
      { id: "61" },
      { permalink: "https://www.instagram.com/reel/abc/" },
    );
    expect(await instagram.publish(account, "clip.mp4", "caption")).toEqual({
      status: "published",
      publishedUrl: "https://www.instagram.com/reel/abc/",
    });
    expect(fetch.mock.calls[0][1].body.get("upload_type")).toBe("resumable");
    expect(fetch.mock.calls[1][0]).toBe(
      "https://rupload.facebook.com/ig-api-upload/v27.0/55",
    );
    expect(fetch.mock.calls[1][1].headers.file_size).toBe("3");
    expect(fetch.mock.calls[4][1].body.get("creation_id")).toBe("55");
  });

  it("fails before submission and requests review for ambiguous remote outcomes", async () => {
    respond({ id: "11" }, { success: true }, { status_code: "ERROR" });
    expect(
      (await instagram.publish(account, "clip.mp4", "caption")).status,
    ).toBe("failed");
    respond({ id: "12" }, { success: true }, { status_code: "FINISHED" });
    fetch.mockRejectedValueOnce(new Error("network timeout"));
    expect(
      (await instagram.publish(account, "clip.mp4", "caption")).status,
    ).toBe("review");
    respond({ id: "13" });
    fetch.mockRejectedValueOnce(new Error("network timeout"));
    expect(
      (await facebook.publish(account, "clip.mp4", "caption")).status,
    ).toBe("review");
  });
});
