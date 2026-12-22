import { describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import app from "./app.js";
import { localClock, runDaily } from "./jobs/daily.job.js";
import { platforms, parseCaptions } from "./services/library.service.js";
import { outcome } from "./integrations/uploadPost.js";
import Log from "./models/PublishingLog.js";

describe("Daily publishing", () => {
  it("uses Karachi calendar days and removes production notes", () => {
    expect(localClock(new Date("2026-12-22T19:03Z"))).toEqual({
      date: "2026-12-23",
      time: "00:03",
    });
    expect(
      parseCaptions(
        "CAPTION\nHello\nON-SCREEN SEQUENCE\nVideo\nHASHTAGS\n#tag\nSTATUS\nDraft",
      ).linkedin,
    ).toBe("Hello\n\n#tag");
    expect(
      parseCaptions("FACEBOOK\nHello\nHASHTAGS: #tag\nINSTAGRAM\nBye").facebook,
    ).toBe("Hello\n#tag");
  });

  it("distinguishes queue acceptance, drafts, skips and confirmed delivery", () => {
    expect(outcome({ success: true, request_id: "x" }, "instagram")).toBeNull();
    expect(
      outcome(
        {
          results: [
            { platform: "tiktok", success: true, fallback_to_inbox: true },
          ],
        },
        "tiktok",
      ).status,
    ).toBe("review");
    expect(
      outcome({ results: { facebook: { skipped: true } } }, "facebook").status,
    ).toBe("failed");
    expect(
      outcome(
        { results: [{ platform: "linkedin", success: true }] },
        "linkedin",
      ).status,
    ).toBe("published");
  });

  it("refuses malformed setup and schedule requests", async () => {
    await request(app)
      .put("/api/v1/daily")
      .send({ time: "25:61", enabled: true })
      .expect(400);
    await request(app)
      .post("/api/v1/daily/sync")
      .type("form")
      .send({})
      .expect(415);
  });

  it.runIf(process.env.TEST_MONGO_URI)(
    "resumes at separate positions and survives competing ticks and a timeout",
    async () => {
      const root = await mkdtemp(path.join(os.tmpdir(), "postpilot-"));
      const dbName = "postpilot_test_" + randomUUID().replaceAll("-", "");
      vi.stubEnv("TOKEN_ENCRYPTION_KEY", randomUUID());
      vi.stubEnv("CONTENT_ROOT", root);
      const first =
        "First JavaScript lesson about working with basic types and variables.";
      const second =
        "Another programming lesson on building web applications with Node.";
      const sent = new Map();
      let submissions = 0;
      let plan = "default";
      let facebookPin = "456";
      try {
        await mongoose.connect(process.env.TEST_MONGO_URI, { dbName });
        const folder = path.join(root, "reels-social-media");
        await mkdir(folder);
        for (const [number, caption] of [
          ["01", first],
          ["02", second],
        ]) {
          await writeFile(
            path.join(folder, "reel-" + number + "-clip.mp4"),
            "test",
          );
          await writeFile(
            path.join(folder, "reel-" + number + "-posting-pack.txt"),
            "CAPTION\n" + caption,
          );
        }
        vi.stubGlobal("fetch", async (url, options) => {
          const { pathname, searchParams } = new URL(url);
          if (pathname.endsWith("/users"))
            return Response.json({ profiles: [{ username: "user" }], plan });
          if (pathname.endsWith("/facebook-page"))
            return Response.json({
              pages: [{ id: "456", name: "Test Page" }, { id: "789", name: "Other" }],
              selected_page_id: facebookPin,
            });
          if (pathname.endsWith("/linkedin-page"))
            return Response.json({
              pages: [{ id: "urn:li:organization:123", name: "Test Company" }],
              selected_page_id: null,
            });
          if (pathname.includes("/users/"))
            return Response.json({
              profile: {
                social_accounts: Object.fromEntries(
                  platforms.map((p) => [p, { username: p }]),
                ),
              },
            });
          if (pathname.endsWith("/media"))
            return Response.json({
              media:
                searchParams.get("platform") === "facebook"
                  ? [{ caption: first, timestamp: "2025-01-01" }]
                  : [],
            });
          if (pathname.endsWith("/upload")) {
            submissions++;
            const id = options.headers["Idempotency-Key"];
            const platform = options.body.get("platform[]");
            if (platform === "facebook") expect(options.body.get("facebook_page_id")).toBe("456");
            if (platform === "linkedin") expect(options.body.get("target_linkedin_page_id")).toBe("123");
            sent.set(id, [platform, options.body.get("title")]);
            if (platform === "instagram")
              throw Error("Timed out after sending");
            return Response.json({ success: true, request_id: id });
          }
          const [platform] = sent.get(searchParams.get("request_id"));
          return Response.json({
            status: "completed",
            results: [{ platform, success: platform !== "tiktok" }],
          });
        });
        const daily = "/api/v1/daily";
        const enable = () =>
          request(app).put(daily).send({ enabled: true, time: "09:00" });
        const start = new Date("2026-12-23T04:00Z");
        await runDaily(start);
        await enable().expect(409);
        facebookPin = null;
        await request(app).post(daily + "/sync").send({ key: "private-key" }).expect(409);
        facebookPin = "456";
        await request(app).post(daily + "/sync").send({ key: "private-key" }).expect(200);
        await enable().expect(409);
        plan = "Basic";
        facebookPin = "789";
        await request(app).post(daily + "/sync").send({}).expect(409);
        facebookPin = "456";
        await request(app)
          .post(daily + "/sync")
          .send({ profile: "user", linkedinPage: "123", key: "private-key" })
          .expect(200);
        const state = await request(app).get(daily).expect(200);
        expect(state.body.data).toMatchObject({
          profile: "user", linkedinPage: "123", facebookPage: "456", freePlan: false,
          names: { facebook: "Test Page", linkedin: "Test Company" },
        });
        expect(state.text).not.toContain("encryptedKey");
        expect(state.text).not.toContain("private-key");
        const video = state.body.data.items[0]._id;
        await request(app)
          .get(daily + "/" + video + "/video")
          .set("Range", "bytes=0-1")
          .expect(206);
        await request(app)
          .delete("/api/v1/posts/" + video)
          .expect(404);
        await request(app)
          .post("/api/v1/posts/" + video + "/publish")
          .expect(409);
        await request(app)
          .post(daily + "/sync")
          .send({})
          .expect(200);
        expect(state.body.data.items[0].results.facebook.imported).toBe(true);
        await enable().expect(200);
        await runDaily(new Date(+start - 60000));
        expect(sent.size).toBe(0);
        await Promise.all([runDaily(start), runDaily(start)]);
        expect(Object.fromEntries(sent.values())).toEqual({
          facebook: second,
          instagram: first,
          tiktok: first,
          linkedin: first,
        });
        expect(await Log.countDocuments({ status: "pending" })).toBe(4);
        await runDaily(new Date(+start + 90000));
        await runDaily(new Date(+start + 120000));
        expect(await Log.countDocuments({ status: "published" })).toBe(4);
        expect(await Log.countDocuments({ status: "failed" })).toBe(1);
        await runDaily(new Date(+start + 86400000));
        expect(sent.size).toBe(6);
        expect(submissions).toBe(6);
      } finally {
        vi.unstubAllGlobals();
        vi.unstubAllEnvs();
        if (mongoose.connection.name === dbName)
          await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
        await rm(root, { recursive: true, force: true });
      }
    },
    20000,
  );
});
