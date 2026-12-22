import { it, expect, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import app from "./app.js";
import { adapters, apps, saveConnections, loadApps } from "./services/direct.service.js";
import { runDaily } from "./jobs/daily.job.js";
import { tiktok } from "./integrations/direct/tiktok.js";

it("rejects unbound OAuth callbacks", async () => {
  await request(app).get("/api/v1/direct/meta/callback?code=bad&state=bad").expect(400);
});

it("uses PKCE for TikTok desktop authorization and reads public video captions", async () => {
  vi.stubEnv("TIKTOK_CLIENT_KEY", "local");
  vi.stubEnv("TIKTOK_REDIRECT_URI", "http://127.0.0.1:5000/api/v1/direct/tiktok/callback");
  try {
    const url = new URL(tiktok.authorize("state", "verifier"));
    expect(url.searchParams.get("code_challenge")).toMatch(/^[a-f0-9]{64}$/);
    expect(url.searchParams.get("scope")).toContain("video.upload");
    vi.stubGlobal("fetch", async () => Response.json({ data: { videos: [
      { video_description: "A video", create_time: 1700000000, share_url: "https://www.tiktok.com/" },
    ] }, error: { code: "ok" } }));
    expect((await tiktok.history({ token: "example" }))[0].caption).toBe("A video");
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

it.runIf(process.env.TEST_MONGO_URI)("connects directly, scans a prior upload, avoids duplicates and keeps TikTok manual", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "direct-"));
  const dbName = "direct_test_" + randomUUID().replaceAll("-", "");
  vi.stubEnv("TOKEN_ENCRYPTION_KEY", randomUUID());
  vi.stubEnv("CONTENT_ROOT", root);
  vi.stubEnv("META_REDIRECT_URI", "http://127.0.0.1:5000/api/v1/direct/meta/callback");
  vi.stubGlobal("fetch", vi.fn(() => { throw Error("unexpected network"); }));
  try {
    await mongoose.connect(process.env.TEST_MONGO_URI, { dbName });
    const dir = path.join(root, "reels-social-media");
    await mkdir(dir);
    const first = "This is the first of two lengthy captions matching a video posted yesterday";
    for (const [id, caption] of [["01", first], ["02", "This second caption belongs to a new video for the next publishing day"]]) {
      await writeFile(path.join(dir, "reel-" + id + "-video.mp4"), "test");
      await writeFile(path.join(dir, "reel-" + id + "-posting-pack.txt"), "CAPTION\n" + caption);
    }
    const now = new Date("2026-12-25T04:00:00Z");
    await runDaily(now);
    const direct = "/api/v1/direct";
    const daily = "/api/v1/daily";
    await request(app).put(direct + "/meta/config").send({ FACEBOOK_APP_ID: "123", FACEBOOK_APP_SECRET: "app-secret" }).expect(200);
    await loadApps();
    const auth = await request(app).post(direct + "/meta/connect").send({}).expect(200);
    const state = new URL(auth.body.data.url).searchParams.get("state");
    const cookie = auth.headers["set-cookie"][0].split(";")[0];
    const callback = direct + "/meta/callback?code=test&state=" + state;
    await request(app).get(callback).expect(400);
    const account = { id: "456", name: "TechSolNexa", token: "test-secret", expiresAt: null };
    vi.spyOn(apps.meta, "connect").mockResolvedValue({ facebook: account });
    await request(app).get(callback).set("Cookie", cookie).expect("Location", "/accounts?connected=meta");
    await request(app).get(callback).set("Cookie", cookie).expect(400);
    await saveConnections("tiktok", { tiktok: account });
    await expect(saveConnections("meta", { facebook: { ...account, id: "changed" } })).rejects.toThrow("different");
    vi.spyOn(adapters.facebook, "history").mockResolvedValue([{ caption: first, timestamp: "2026-12-22" }]);
    vi.spyOn(adapters.tiktok, "history").mockResolvedValue([]);
    const publish = vi.spyOn(adapters.facebook, "publish").mockResolvedValue({ status: "published" });
    const draft = vi.spyOn(adapters.tiktok, "draft").mockResolvedValue("draft-id");
    await request(app).post(daily + "/sync").send({}).expect(200);
    const list = await request(app).get(daily).expect(200);
    expect(list.text).not.toContain("directTokens");
    expect(list.text).not.toContain("test-secret");
    expect(list.body.data.items[0].results.facebook.imported).toBe(true);
    await request(app).put(daily).send({ enabled: true, time: "09:00" }).expect(200);
    await Promise.all([runDaily(now), runDaily(now)]);
    expect(publish).toHaveBeenCalledTimes(1);
    expect(publish.mock.calls[0][1]).toContain("reel-02");
    expect(draft).not.toHaveBeenCalled();
    const route = direct + "/draft/" + list.body.data.items[0]._id;
    await request(app).post(route).send({}).expect(409);
    await request(app).post(route).send({ confirmed: true }).expect(200);
    await request(app).post(route).send({ confirmed: true }).expect(409);
    expect(draft).toHaveBeenCalledTimes(1);
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await rm(root, { recursive: true, force: true });
  }
}, 40000);
