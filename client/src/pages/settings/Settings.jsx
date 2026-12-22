import { useState } from "react";
import PageHeader from "../../components/common/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function Settings() {
  const [form, setForm] = useState(() => ({
    timezone: localStorage.getItem("postpilot-timezone") || "Asia/Karachi",
    theme: localStorage.getItem("postpilot-theme") || "system",
    emailNotifications:
      localStorage.getItem("postpilot-email-notifications") !== "false",
    scheduleReminders:
      localStorage.getItem("postpilot-schedule-reminders") !== "false",
  }));
  function save(event) {
    event.preventDefault();
    localStorage.setItem("postpilot-timezone", form.timezone);
    localStorage.setItem("postpilot-theme", form.theme);
    localStorage.setItem(
      "postpilot-email-notifications",
      String(form.emailNotifications),
    );
    localStorage.setItem(
      "postpilot-schedule-reminders",
      String(form.scheduleReminders),
    );
    const dark =
      form.theme === "dark" ||
      (form.theme === "system" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }
  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Manage your profile, security, timezone, and preferences."
      />
      <form className="grid grid-cols-1 gap-4 lg:grid-cols-2" onSubmit={save}>
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-bold">Preferences</h2>
          <label className="mb-4 flex flex-col gap-2 text-xs font-bold">
            Display timezone
            <select
              className="h-10 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-3 text-sm"
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
            >
              <option>Asia/Karachi</option>
              <option>UTC</option>
              <option>Europe/London</option>
              <option>America/New_York</option>
            </select>
          </label>
          <label className="mb-4 flex flex-col gap-2 text-xs font-bold">
            Theme
            <select
              className="h-10 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-3 text-sm"
              value={form.theme}
              onChange={(e) => setForm({ ...form, theme: e.target.value })}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>
          </label>
          <label className="flex h-10 items-center justify-between text-xs font-bold">
            <span>Email notifications</span>
            <input
              className="size-4 accent-indigo-600"
              type="checkbox"
              checked={form.emailNotifications}
              onChange={(e) =>
                setForm({ ...form, emailNotifications: e.target.checked })
              }
            />
          </label>
          <label className="mt-2 flex h-10 items-center justify-between text-xs font-bold">
            <span>Schedule reminders</span>
            <input
              className="size-4 accent-indigo-600"
              type="checkbox"
              checked={form.scheduleReminders}
              onChange={(e) =>
                setForm({ ...form, scheduleReminders: e.target.checked })
              }
            />
          </label>
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-bold">Workspace identity</h2>
          <p className="text-sm text-[var(--app-muted)]">
            This is an open personal workspace. Daily publishing uses the server
            timezone shown in Daily queue.
          </p>
        </Card>
        <div className="flex justify-end lg:col-span-2">
          <Button type="submit">Save changes</Button>
        </div>
      </form>
    </div>
  );
}
