import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api from "../../services/api";
import PageHeader from "../../components/common/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function CreatePost() {
  const { id } = useParams();
  const { data: existing, isLoading } = useQuery({
    queryKey: ["post", id],
    enabled: Boolean(id),
    queryFn: async () => (await api.get(`/posts/${id}`)).data.data,
  });
  const accountsQuery = useQuery({
    queryKey: ["facebook-accounts"],
    queryFn: async () =>
      (await api.get("/integrations/facebook/status")).data.data.accounts || [],
  });
  if (id && isLoading)
    return (
      <div className="grid min-h-64 place-items-center text-sm text-[var(--app-muted)]">
        Loading post...
      </div>
    );
  if (id && existing)
    return (
      <PostEditor
        key={existing._id}
        id={id}
        initialPost={existing}
        facebookAccounts={accountsQuery.data || []}
      />
    );
  return (
    <PostEditor
      id={null}
      initialPost={null}
      facebookAccounts={accountsQuery.data || []}
    />
  );
}

function PostEditor({ id, initialPost, facebookAccounts }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(() =>
    initialPost
      ? {
          title: initialPost.title || "",
          caption: initialPost.caption || "",
          status: initialPost.status || "draft",
          scheduledAt: initialPost.scheduledAt
            ? new Date(initialPost.scheduledAt).toISOString().slice(0, 16)
            : "",
          selectedPlatforms: initialPost.selectedPlatforms || [],
          selectedAccounts: initialPost.selectedAccounts || [],
        }
      : {
          title: "",
          caption: "",
          status: "draft",
          scheduledAt: "",
          selectedPlatforms: [],
          selectedAccounts: [],
        },
  );
  const [saving, setSaving] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }
  async function save(status) {
    setSaving(true);
    try {
      const payload = {
        ...form,
        status,
        scheduledAt: form.scheduledAt
          ? new Date(form.scheduledAt).toISOString()
          : null,
      };
      const response = id
        ? await api.put(`/posts/${id}`, payload)
        : await api.post("/posts", payload);
      if (status === "scheduled" && form.scheduledAt)
        await api.post("/schedule", {
          postId: response.data.data._id,
          scheduledAt: payload.scheduledAt,
        });
      toast.success(status === "draft" ? "Draft saved" : "Post scheduled");
      navigate("/posts");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save post");
    } finally {
      setSaving(false);
    }
  }
  async function publishNow() {
    setSaving(true);
    try {
      let postId = id;
      const payload = { ...form, status: "processing", scheduledAt: null };
      if (!postId) {
        const response = await api.post("/posts", payload);
        postId = response.data.data._id;
      } else {
        await api.put(`/posts/${postId}`, payload);
      }
      await api.post(`/posts/${postId}/publish`);
      toast.success("Post published to Facebook");
      navigate("/posts");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to publish post");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Post editor"
        title={id ? "Edit post" : "Create post"}
        description="Prepare your content and publishing preferences."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="p-5">
          <label className="mb-4 flex flex-col gap-2 text-xs font-bold">
            Post title
            <input
              className="h-10 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="Internal title"
            />
          </label>
          <label className="flex flex-col gap-2 text-xs font-bold">
            Caption
            <textarea
              className="min-h-48 resize-y rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-3 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10"
              rows={9}
              value={form.caption}
              onChange={(e) => update("caption", e.target.value)}
              placeholder="Write your post caption..."
            />
          </label>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="col-span-full mb-1 flex flex-col">
              <strong className="text-sm">Platforms</strong>
              <small className="mt-1 text-xs text-[var(--app-muted)]">
                For automatic cross-posting, use Daily queue.
              </small>
            </div>
            {["facebook", "instagram", "tiktok", "linkedin"].map((platform) => {
              const selected = form.selectedPlatforms.includes(platform);
              return (
                <button
                  type="button"
                  className={`h-10 rounded-lg border text-xs font-bold capitalize ${selected ? "border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300" : "border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)]"}`}
                  key={platform}
                  onClick={() =>
                    update(
                      "selectedPlatforms",
                      selected
                        ? form.selectedPlatforms.filter(
                            (item) => item !== platform,
                          )
                        : [...form.selectedPlatforms, platform],
                    )
                  }
                >
                  {platform}
                </button>
              );
            })}
          </div>
        </Card>
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-sm font-bold">Publishing</h2>
          <label className="flex flex-col gap-2 text-xs font-bold">
            Schedule date and time
            <input
              className="h-10 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-3 text-sm outline-none"
              type="datetime-local"
              value={form.scheduledAt}
              onChange={(e) => update("scheduledAt", e.target.value)}
            />
          </label>
          <div className="my-3 rounded-lg bg-[var(--app-surface-subtle)] p-3 text-xs leading-5 text-[var(--app-muted)]">
            Manual scheduling uses the optional Facebook worker. Daily videos
            run separately.
          </div>
          <Button
            className="w-full"
            disabled={saving}
            onClick={() => save(form.scheduledAt ? "scheduled" : "draft")}
          >
            {saving
              ? "Saving..."
              : form.scheduledAt
                ? "Schedule post"
                : "Save draft"}
          </Button>
          <Button
            variant="secondary"
            className="mt-2 w-full"
            disabled={saving}
            onClick={() => save("draft")}
          >
            Save as draft
          </Button>
          {form.selectedPlatforms.includes("facebook") && (
            <Button
              variant="secondary"
              className="mt-2 w-full"
              disabled={
                saving ||
                (facebookAccounts.length > 0 && !form.selectedAccounts?.length)
              }
              onClick={publishNow}
            >
              Publish to Facebook
            </Button>
          )}
        </Card>
      </div>
      {form.selectedPlatforms.includes("facebook") && (
        <div className="mt-5">
          <strong className="text-sm">Facebook Page</strong>
          {facebookAccounts.length ? (
            <select
              className="mt-2 h-10 w-full rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-3 text-sm"
              value={form.selectedAccounts?.[0] || ""}
              onChange={(e) =>
                update(
                  "selectedAccounts",
                  e.target.value ? [e.target.value] : [],
                )
              }
            >
              <option value="">Select a connected Page</option>
              {facebookAccounts.map((account) => (
                <option value={account._id} key={account._id}>
                  {account.accountName}
                </option>
              ))}
            </select>
          ) : (
            <p className="mt-2 text-xs text-[var(--app-muted)]">
              Connect a Facebook Page before publishing.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
