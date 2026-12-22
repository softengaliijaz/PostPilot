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

function Connect({ data, send, busy }) {
  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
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
        Link all four accounts in one{" "}
        <a
          className="font-semibold underline"
          href="https://app.upload-post.com/"
          target="_blank"
          rel="noreferrer"
        >
          Upload-Post profile
        </a>
        . Pin the correct Facebook and LinkedIn Pages there. Use that same
        LinkedIn organization ID here. The scan reads existing posts without
        publishing. The service sends videos and captions to Upload-Post when
        you enable publishing. Provider limits and fees may apply.
      </p>
      <form
        onSubmit={submit}
        className="grid gap-3 text-xs font-semibold sm:grid-cols-2 xl:grid-cols-4"
      >
        <label className="grid gap-2">
          Profile username
          <input
            required
            className={input}
            name="profile"
            defaultValue={data.profile}
          />
        </label>
        <label className="grid gap-2">
          LinkedIn Page ID
          <input
            required
            className={input}
            name="linkedinPage"
            pattern="[0-9]+"
            defaultValue={data.linkedinPage}
          />
        </label>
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
              {log && (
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
        "Confirm that the next videos are correct, including any older posts the scan missed. Start publishing to all four accounts? Uploads can start immediately after the scheduled time.",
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
        description="One video per platform each day, starting with its first missing upload."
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
            {syncedAt && !enabled && (
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => send(() => api.post("/daily/sync", {}))}
              >
                <RefreshCw size={16} />
                Sync
              </Button>
            )}
            <Button
              disabled={busy || (!enabled && (!syncedAt || !items.length))}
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
        {!enabled && <Connect data={data} send={send} busy={busy} />}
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
                  {syncedAt ? count + " / " + items.length : "Unchecked"}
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
                {!syncedAt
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
                          : log?.status || (syncedAt ? "Queued" : "Unchecked")}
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
