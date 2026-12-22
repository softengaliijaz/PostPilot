import path from "node:path";
import { readFile, readdir, realpath, stat } from "node:fs/promises";
import Post from "../models/Post.js";

export const platforms = ["facebook", "instagram", "tiktok", "linkedin"];
export const libraryRoot = () => process.env.CONTENT_ROOT || "E:\\TechSolNexa";

export function parseCaptions(text) {
  const sections = {};
  let key;
  for (const line of text.replaceAll("\r", "").split("\n")) {
    const label = line
      .trim()
      .toUpperCase()
      .replace(/ CAPTION$/, "");
    if (
      /^(FACEBOOK|INSTAGRAM|TIKTOK|LINKEDIN|X|THREADS|PINTEREST|YOUTUBE|INSTAGRAM \/ FACEBOOK|SHORT CAPTION FOR TIKTOK OR YOUTUBE SHORTS|CAPTION|HASHTAGS|STATUS|VOICEOVER SCRIPT|ON-SCREEN SEQUENCE)$/.test(
        label,
      )
    ) {
      key = label;
      sections[key] = [];
    } else if (key) sections[key].push(line.replace(/^HASHTAGS:\s*/i, ""));
  }
  const read = (name) => sections[name]?.join("\n").trim();
  const shared = [read("CAPTION"), read("HASHTAGS")]
    .filter(Boolean)
    .join("\n\n");
  return Object.fromEntries(
    platforms.map((platform) => {
      const specific = read(platform.toUpperCase());
      const alternative =
        platform === "tiktok"
          ? read("SHORT CAPTION FOR TIKTOK OR YOUTUBE SHORTS")
          : platform !== "linkedin" && read("INSTAGRAM / FACEBOOK");
      return [platform, specific || alternative || shared];
    }),
  );
}

export async function videoFile(relative) {
  const root = await realpath(libraryRoot());
  const file = await realpath(path.resolve(root, relative));
  const local = path.relative(root, file);
  if (local.startsWith("..") || path.isAbsolute(local) || !/\.mp4$/i.test(file))
    throw Error("Invalid video");
  return file;
}

async function* folders(directory) {
  const files = await readdir(directory, { withFileTypes: true });
  yield [directory, files.filter((f) => f.isFile()).map((f) => f.name)];
  for (const entry of files) {
    if (entry.isDirectory() && !entry.name.startsWith("."))
      yield* folders(path.join(directory, entry.name));
  }
}

export async function discover(root = libraryRoot()) {
  const rows = [];
  const warnings = [];
  for (const group of ["reels-social-media", "social-series"]) {
    const base = path.join(root, group);
    if (!(await stat(base).catch(() => null))?.isDirectory()) continue;
    for await (const [directory, names] of folders(base)) {
      for (const name of names) {
        const match = /^(reel|day)-(\d+)-(.+)\.mp4$/i.exec(name);
        if (!match) continue;
        const [, kind, number, slug] = match;
        const series = path
          .relative(base, directory)
          .match(/^series-(\d+)-/i)?.[1];
        if (
          group === "social-series"
            ? !series || kind !== "day"
            : kind !== "reel"
        )
          continue;
        const sourceKey =
          (series ? "series-" + series.padStart(3, "0") : "reel") +
          "-" +
          number.padStart(3, "0");
        const prefix = kind + "-" + number;
        const copy = [
          prefix + "-social-captions.txt",
          prefix + "-posting-pack.txt",
          "Caption - reel " + Number(number) + ".txt",
        ].find((candidate) => names.includes(candidate));
        const file = path.join(directory, name);
        const captions =
          copy &&
          parseCaptions(await readFile(path.join(directory, copy), "utf8"));
        if (
          !captions ||
          platforms.some((p) => !captions[p]) ||
          !(await stat(file)).size
        ) {
          warnings.push("Incomplete video or captions for " + name);
          continue;
        }
        const oldCopy = prefix + "-posting-copy.txt";
        const historyCaptions = names.includes(oldCopy)
          ? [
              ...new Set(
                Object.values(
                  parseCaptions(
                    await readFile(path.join(directory, oldCopy), "utf8"),
                  ),
                ).filter(Boolean),
              ),
            ]
          : [];
        const title =
          (series ? "Series " + Number(series) + " / Day " : "Reel ") +
          number +
          " · " +
          slug.replaceAll("-", " ");
        rows.push({
          sourceKey,
          title,
          captions,
          historyCaptions,
          videoPath: path.relative(root, file),
        });
      }
    }
  }
  if (new Set(rows.map((r) => r.sourceKey)).size !== rows.length)
    throw Error("Duplicate episode number");
  return {
    rows: rows.sort((a, b) => a.sourceKey.localeCompare(b.sourceKey)),
    warnings,
  };
}

export async function syncLibrary() {
  const { rows, warnings } = await discover();
  if (!rows.length) throw Error("No videos found");
  const existing = await Post.find({ sourceKey: { $exists: true } })
    .select("sourceKey status videoPath historyCaptions captions")
    .lean();
  const lookup = new Map(existing.map((post) => [post.sourceKey, post]));
  const changes = [];
  for (const row of rows) {
    const saved = lookup.get(row.sourceKey);
    if (!saved) {
      changes.push({
        updateOne: {
          filter: { sourceKey: row.sourceKey },
          update: {
            $setOnInsert: {
              ...row,
              caption: row.captions.facebook,
              status: "pending",
              available: true,
              selectedPlatforms: platforms,
            },
          },
          upsert: true,
        },
      });
    } else if (
      saved.status === "pending" &&
      (row.videoPath !== saved.videoPath ||
        JSON.stringify(saved.historyCaptions) !==
          JSON.stringify(row.historyCaptions) ||
        platforms.some((p) => saved.captions[p] !== row.captions[p]))
    ) {
      changes.push({
        updateOne: {
          filter: { _id: saved._id, status: "pending" },
          update: { $set: { ...row, caption: row.captions.facebook } },
        },
      });
    }
  }
  if (changes.length) await Post.bulkWrite(changes);
  const keys = rows.map((row) => row.sourceKey);
  await Post.updateMany(
    {
      sourceKey: { $exists: true, $nin: keys },
      status: "pending",
      available: true,
    },
    { available: false },
  );
  await Post.updateMany(
    { sourceKey: { $in: keys }, status: "pending", available: { $ne: true } },
    { available: true },
  );
  return warnings;
}
