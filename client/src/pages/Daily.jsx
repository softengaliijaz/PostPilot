import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Play,
  Pause,
  RefreshCw,
  ChevronDown,
  ExternalLink,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import Card from "../components/ui/Card";
import PageHeader from "../components/common/PageHeader";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";

const input =
  "min-w-0 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] p-2 text-sm";
const platformNames = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
};
const tones = {
  published: "success",
  failed: "danger",
  review: "warning",
  retry: "warning",
  pending: "info",
};
const format = (value) => new Date(value).toLocaleString();
const webDestinations = {
  facebook: "https://business.facebook.com/",
  instagram: "https://www.instagram.com/",
  tiktok: "https://www.tiktok.com/tiktokstudio/upload",
  linkedin: "https://www.linkedin.com/feed/",
};

function Connect({ data, send, busy }) {
  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    if (!values.profile.trim()) delete values.profile;
    form.elements.key.value = "";
    send(() => api.post("/daily/sync", values));
  }
  return (
    <details
      open={!data.syncedAt}
      className="mt-4 border-t border-[var(--app-border)] pt-4"
    >
      <summary className="cursor-pointer font-semibold">
        {data.syncedAt ? "Reconnect profile" : "Connect your four accounts"}
      </summary>
      <p className="my-3 max-w-3xl text-xs leading-5 text-[var(--app-muted)]">
        Link Facebook, Instagram, TikTok and LinkedIn under one profile in{" "}
        <a
          className="font-semibold underline"
          href="https://app.upload-post.com/manage-users"
          target="_blank"
          rel="noreferrer"
        >
          Manage Users
        </a>
        . If you manage multiple Pages, pin the intended Facebook and LinkedIn
        Pages. Then copy your key from{" "}
        <a
          className="font-semibold underline"
          href="https://app.upload-post.com/api-keys"
          target="_blank"
          rel="noreferrer"
        >
          API Keys
        </a>
        . The scan detects your profile and Pages and checks history without
        publishing. Publishing sends videos and captions to Upload-Post. TikTok
        requires a paid plan.
      </p>
      <form
        onSubmit={submit}
        className="grid gap-3 text-xs font-semibold sm:grid-cols-[minmax(0,1fr)_auto]"
      >
        <label className="grid gap-2">
          Upload-Post API key
          <input
            type="password"
            autoComplete="off"
            required
            className={input}
            name="key"
          />
        </label>
        <Button type="submit" className="self-end" disabled={busy}>
          {busy ? "Checking…" : "Scan upload history"}
        </Button>
        <details className="sm:col-span-2">
          <summary className="cursor-pointer">
            Advanced · Choose a profile if you have several
          </summary>
          <label className="mt-3 grid max-w-sm gap-2">
            Profile username
            <input
              className={input}
              name="profile"
              defaultValue={data.profile}
              readOnly={Boolean(data.profile)}
            />
          </label>
        </details>
      </form>
    </details>
  );
}

function Episode({ item, data, send, busy }) {
  const [platform, setPlatform] = useState("facebook");
  const { data: post } = useQuery({
    queryKey: ["post", item._id],
    queryFn: async () => (await api.get("/posts/" + item._id)).data.data,
  });
  const log = item.results[platform];
  function resolve(action) {
    if (
      window.confirm(
        action === "retry"
          ? "Confirm this video is absent from the platform. Retry when publishing resumes?"
          : "Confirm this video was already published on " +
              platformNames[platform] +
              "?",
      )
    ) {
      send(() =>
        api.post("/daily/" + item._id + "/" + platform + "/resolve", {
          action,
        }),
      );
    }
  }
  return (
    <div className="grid gap-4 bg-[var(--app-surface-subtle)] p-4 sm:grid-cols-[160px_1fr]">
      <video
        controls
        preload="metadata"
        aria-label={item.title}
        className="max-h-72 w-full rounded-lg"
        src={"/api/v1/daily/" + item._id + "/video"}
      />
      <div>
        <select
          aria-label="Preview platform"
          className={input}
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
        >
          {data.platforms.map((p) => (
            <option key={p} value={p}>
              {platformNames[p]}
            </option>
          ))}
        </select>
        <p className="my-3 whitespace-pre-wrap break-words text-sm leading-6">
          {post?.captions?.[platform]}
        </p>
        {data.direct && <div className="my-3 flex flex-wrap items-center gap-3 text-xs">
          <Button variant="secondary" size="sm" onClick={async () => {
            try {
              await navigator.clipboard.writeText(post.captions[platform]);
              toast.success("Caption copied");
            } catch { toast.error("Select and copy the caption above."); }
          }} disabled={!post}>Copy caption</Button>
          <a className="underline" href={"/api/v1/daily/" + item._id + "/video"} download={post?.videoPath?.split(/[\\/]/).pop()}>Download MP4</a>
          <a className="underline" href={webDestinations[platform]} target="_blank" rel="noreferrer">Open {platformNames[platform]}</a>
          {platform === "tiktok" && data.names?.tiktok && data.syncedAt && !log &&
            <Button disabled={busy} size="sm" onClick={() => {
              if (window.confirm("Send this video to your TikTok inbox as a draft? Paste the caption and finish publishing in TikTok."))
                send(() => api.post("/direct/draft/" + item._id, { confirmed: true }));
            }}>Send to TikTok drafts</Button>}
        </div>}
        {log && (
          <p className="mb-3 break-all text-xs">
            {format(log.attemptedAt)} {log.errorMessage} {log.requestId}
          </p>
        )}
        {log?.publishedUrl && (
          <a
            className="inline-flex items-center gap-1 text-xs font-bold underline"
            href={log.publishedUrl}
            target="_blank"
            rel="noreferrer"
          >
            Open post <ExternalLink size={14} />
          </a>
        )}
        {!data.enabled &&
          data.syncedAt &&
          data.names?.[platform] &&
          (!log || ["failed", "review"].includes(log.status)) && (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => resolve("published")}
              >
                Already posted on {platformNames[platform]}
              </Button>
              {log && !(platform === "tiktok" && data.direct) && (
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => resolve("retry")}
                >
                  Retry this upload
                </Button>
              )}
            </div>
          )}
      </div>
    </div>
  );
}

export default function Daily() {
  const [expanded, setExpanded] = useState("");
  const [time, setTime] = useState("");
  const [filter, setFilter] = useState("all");
  const client = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: ["daily"],
    refetchInterval: 30000,
    queryFn: async () => (await api.get("/daily")).data.data,
  });
  const { mutate: send, isPending: busy } = useMutation({
    mutationFn: (task) => task(),
    onSuccess: () => {
      client.invalidateQueries();
      toast.success("Queue updated");
    },
    onError: (error) =>
      toast.error(
        error.response?.data?.message || "Check the service connection.",
      ),
  });
  if (!data)
    return (
      <p>
        {isError ? "Cannot reach the daily service." : "Loading daily queue…"}
      </p>
    );
  const { items, enabled, syncedAt } = data;
  function toggle() {
    if (
      !enabled &&
      !window.confirm(
        "Start publishing to " + Object.keys(data.names || {}).filter(p => !data.direct || p !== "tiktok").map(p => platformNames[p]).join(", ") + "? Check for missed matches first. Uploads may start immediately after the scheduled time.",
      )
    )
      return;
    send(() =>
      api.put("/daily", { enabled: !enabled, time: time || data.time }),
    );
  }
  const visible = items.filter(
    (item) =>
      filter === "all" ||
      (filter === "open"
        ? item.status !== "published"
        : item.status === filter),
  );
  return (
    <div>
      <PageHeader
        eyebrow="Automation"
        title="Daily queue"
        description="One video per connected destination each day. Open a video for captions and browser sharing."
      />
      <Card className="mb-4 p-5 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge variant={enabled ? "success" : "neutral"}>
              {enabled ? "Running" : "Paused"}
            </Badge>
            <strong className="ml-3">
              {items.length} videos ·{" "}
              {items.filter((i) => i.status === "published").length} complete
            </strong>
            <p className="mt-2 text-xs text-[var(--app-muted)]">
              Folder scan {data.lastScan ? format(data.lastScan) : "pending"} ·
              History {syncedAt ? format(syncedAt) : "not checked"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs">
              <input
                aria-label="Daily publishing time"
                type="time"
                disabled={enabled}
                className={input}
                value={time || data.time || "09:00"}
                onChange={(e) => setTime(e.target.value)}
              />
              {data.timezone}
            </label>
            {(syncedAt || Object.keys(data.names || {}).length > 0) && !enabled && (
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => send(() => api.post("/daily/sync", {}))}
              >
                <RefreshCw size={16} />
                {syncedAt ? "Sync" : "Scan upload history"}
              </Button>
            )}
            <Button
              disabled={
                busy ||
                (!enabled && (!syncedAt || !items.length || data.freePlan))
              }
              onClick={toggle}
            >
              {enabled ? (
                <>
                  <Pause size={16} />
                  Pause
                </>
              ) : (
                <>
                  <Play size={16} />
                  Start publishing
                </>
              )}
            </Button>
          </div>
        </div>
        {data.freePlan && (
          <p role="alert" className="mt-3">
            Your plan excludes TikTok publishing. Sync again after activating an
            eligible plan.
          </p>
        )}
        {data.issue && (
          <p role="alert" className="mt-3">
            {data.issue}
          </p>
        )}
        {data.warnings?.map((text) => (
          <p key={text} className="mt-3">
            {text}
          </p>
        ))}
        {data.direct ? <p className="mt-4 text-sm">
          <a href="/accounts" className="font-semibold underline">Connect accounts directly</a>
          {" "}and scan history before starting. TikTok drafts require your confirmation and final publication in TikTok.
        </p> : !enabled && <Connect data={data} send={send} busy={busy} />}
        {!enabled && syncedAt && (
          <p className="mt-3 text-xs">
            Check the next videos before starting. Edited captions and posts
            outside available history can be missed. Open a video to correct a
            missed match.
          </p>
        )}
      </Card>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {data.platforms.map((p) => {
          const next = items.find((i) => i.results[p]?.status !== "published");
          const count = items.filter(
            (i) => i.results[p]?.status === "published",
          ).length;
          return (
            <Card key={p} className="p-4">
              <div className="flex items-center justify-between">
                <strong className="text-sm">{platformNames[p]}</strong>
                <Badge>
                  {syncedAt && data.names?.[p] ? count + " / " + items.length : "Unchecked"}
                </Badge>
              </div>
              <p className="my-2 truncate text-xs text-[var(--app-muted)]">
                {data.names?.[p] || "Awaiting connection"}
              </p>
              <div className="mb-3 h-1 overflow-hidden rounded bg-[var(--app-border)]">
                <div
                  className="h-full bg-[var(--app-primary)]"
                  style={{ width: (100 * count) / (items.length || 1) + "%" }}
                />
              </div>
              <p className="text-xs leading-5">
                {!data.names?.[p] ? "Connect in Accounts" : !syncedAt
                  ? "Scan history to find your next video."
                  : next
                    ? next.results[p]?.errorMessage || "Next · " + next.title
                    : "All caught up"}
              </p>
            </Card>
          );
        })}
      </div>
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between p-4">
          <h2 className="text-sm font-bold">Upload checklist</h2>
          <select
            className={input}
            aria-label="Filter videos"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All videos</option>
            <option value="open">Incomplete</option>
            <option value="published">Complete</option>
            <option value="failed">Needs attention</option>
          </select>
        </div>
        {!visible.length && (
          <p className="p-4 text-sm">No videos in this view.</p>
        )}
        {visible.map((item) => (
          <div key={item._id} className="border-t border-[var(--app-border)]">
            <button
              className="grid w-full items-center gap-3 p-4 text-left hover:bg-[var(--app-surface-subtle)] lg:grid-cols-[1fr_1.25fr]"
              aria-expanded={expanded === item._id}
              onClick={() => setExpanded(expanded === item._id ? "" : item._id)}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <ChevronDown className="shrink-0" size={15} />
                {item.title}
                {!item.available && " (offline)"}
              </span>
              <span className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {data.platforms.map((p) => {
                  const log = item.results[p];
                  return (
                    <span key={p} className="flex flex-col items-start gap-1">
                      <span className="text-[10px] text-[var(--app-muted)]">
                        {platformNames[p]}
                      </span>
                      <Badge variant={tones[log?.status]}>
                        {log?.imported
                          ? "Matched"
                          : log?.status || (syncedAt && data.names?.[p] ? (data.direct && p === "tiktok" ? "Manual" : "Queued") : "Unchecked")}
                      </Badge>
                    </span>
                  );
                })}
              </span>
            </button>
            {expanded === item._id && (
              <Episode item={item} data={data} send={send} busy={busy} />
            )}
          </div>
        ))}
      </Card>
    </div>
  );
}
