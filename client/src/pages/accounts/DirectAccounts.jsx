import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import api from "../../services/api";

const providers = {
  meta: {
    title: "Facebook & Instagram", url: "https://developers.facebook.com/apps/",
    platforms: ["facebook", "instagram"],
    help: "Connect a Facebook Page and its linked professional Instagram account. Use Facebook Login for Business for local Reels uploads.",
  },
  linkedin: {
    title: "LinkedIn", url: "https://www.linkedin.com/developers/apps",
    platforms: ["linkedin"],
    help: "Use an approved Community Management app and the numeric ID of a company Page you administer.",
  },
  tiktok: {
    title: "TikTok", url: "https://developers.tiktok.com/apps/",
    platforms: ["tiktok"],
    help: "Use Desktop Login Kit with video.list and video.upload. Review and publish drafts from the TikTok inbox.",
  },
};

function Provider({ app, data, busy, perform }) {
  const { provider, configured, fields, callback } = app;
  const info = providers[provider];
  const accounts = info.platforms.filter(p => data.names[p]);
  const locked = busy || data.enabled || !data.ready;
  const path = "/direct/" + provider;
  function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    form.reset();
    perform(() => api.put(path + "/config", values));
  }
  return <Card className="flex flex-col gap-3 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-base font-bold">{info.title}</h2>
      <Badge variant={accounts.length ? "success" : "neutral"}>{accounts.length ? "Linked" : configured ? "Ready to connect" : "App setup"}</Badge>
    </div>
    <p className="text-xs leading-5 text-[var(--app-muted)]">{info.help}</p>
    {info.platforms.map(p => <div className="flex flex-wrap justify-between gap-1 text-xs" key={p}>
      <span className="capitalize">{p}</span><strong>{data.names[p] || "Not connected"}</strong>
    </div>)}
    <details open={!configured} className="rounded-lg bg-[var(--app-surface-subtle)] p-3 text-xs">
      <summary className="cursor-pointer font-bold">Developer app setup</summary>
      <p className="my-2 leading-5"><a href={info.url} target="_blank" rel="noreferrer" className="font-semibold underline">Open developer portal</a> and register this callback address.</p>
      <code className="block select-all break-all">{callback}</code>
      <form onSubmit={save} className="mt-3 grid gap-3">
        {fields.map((field, i) => {
          const optional = provider === "meta" && i > 1;
          return <label className="grid gap-1" key={field}>
            {field.replaceAll("_", " ")} {optional && "(optional)"}
            <input name={field} type={i === 1 ? "password" : "text"} autoComplete="off" required={!optional}
              className="min-w-0 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] p-2" />
          </label>;
        })}
        <Button size="sm" variant="secondary" type="submit" disabled={locked}>Save app credentials</Button>
      </form>
    </details>
    <Button className="mt-auto" disabled={locked || !configured} onClick={() => perform(async () => {
      const { data: response } = await api.post(path + "/connect", {});
      window.location.assign(response.data.url);
    })}>{accounts.length ? "Reconnect" : "Connect"} {info.title}</Button>
    {!!accounts.length && <Button variant="secondary" disabled={locked} onClick={() => {
      if (window.confirm("Remove local access for " + info.title + "? Upload history will be kept.")) perform(() => api.post(path + "/disconnect", {}));
    }}>Disconnect</Button>}
  </Card>;
}

export default function DirectAccounts() {
  const [params] = useSearchParams();
  const client = useQueryClient();
  const { data, isError } = useQuery({ queryKey: ["direct"], queryFn: async () => (await api.get("/direct")).data.data });
  const { mutate: perform, isPending: busy } = useMutation({
    mutationFn: action => action(),
    onSuccess: () => client.invalidateQueries(),
    onError: error => toast.error(error.response?.data?.message || "Account setup failed."),
  });
  if (!data) return <p>{isError ? "Cannot reach the account service." : "Checking connections…"}</p>;
  if (data.legacy) return <Link className="underline" to="/daily">Manage the existing Upload-Post queue</Link>;
  return <section className="mb-6 text-sm">
    <p className="mb-4 max-w-3xl leading-6">Connect directly through the network's sign-in page. Your passwords stay with each network. Save the developer app settings once, then connect and scan before starting the queue.</p>
    {!data.ready && <p role="alert">Set TOKEN_ENCRYPTION_KEY on the server first.</p>}
    {data.enabled && <p className="mb-3">Pause the daily queue to change connections.</p>}
    {params.has("failed") && <p className="mb-3" role="alert">Connection incomplete. Check app permissions, Page IDs, callback address and account choice.</p>}
    {params.has("connected") && <p className="mb-3" role="status">Connection saved. Check the account names and scan your history.</p>}
    <div className="grid gap-4 xl:grid-cols-3">
      {data.providers.map(app => <Provider key={app.provider} {...{ app, data, busy, perform }} />)}
    </div>
    <div className="mt-4 flex flex-wrap gap-3">
      <Button disabled={data.enabled || busy || !Object.keys(data.names).length} onClick={() => perform(async () => {
        await api.post("/daily/sync", {});
        toast.success("History scanned. Publishing is paused.");
      })}>{busy ? "Working…" : "Scan upload history"}</Button>
      <Link className="self-center font-semibold underline" to="/daily">View daily queue</Link>
    </div>
  </section>;
}
