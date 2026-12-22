import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ListChecks,
  CalendarDays,
  Users,
  Image,
  History,
  BarChart3,
  Bell,
  Settings,
  Menu,
  X,
  Search,
  Plus,
  Sun,
  Moon,
} from "lucide-react";
import Button from "../ui/Button";

const nav = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/daily", label: "Daily queue", icon: History },
  { to: "/posts", label: "Posts", icon: ListChecks },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/accounts", label: "Accounts", icon: Users },
  { to: "/media", label: "Media Library", icon: Image },
  { to: "/history", label: "Publishing History", icon: History },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
];

export default function DashboardLayout() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("postpilot-theme") || "system",
  );
  const navigate = useNavigate();

  useEffect(() => {
    if (theme !== "system") return undefined;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applySystemTheme = () => {
      document.documentElement.dataset.theme = media.matches ? "dark" : "light";
    };
    applySystemTheme();
    media.addEventListener("change", applySystemTheme);
    return () => media.removeEventListener("change", applySystemTheme);
  }, [theme]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("postpilot-theme", next);
    document.documentElement.dataset.theme = next;
  }

  return (
    <div className="min-h-screen bg-[var(--app-bg)] lg:grid lg:grid-cols-[238px_minmax(0,1fr)]">
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[238px] flex-col border-r border-[var(--app-border)] bg-[var(--app-sidebar)] p-4 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-11 items-center justify-between px-2">
          <button
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight"
            onClick={() => navigate("/dashboard")}
          >
            <span className="grid size-8 place-items-center rounded-lg bg-indigo-600 text-sm text-white shadow-[0_6px_16px_rgba(79,70,229,0.24)]">
              P
            </span>
            PostPilot
          </button>
          <button
            className="grid size-9 place-items-center rounded-lg border border-[var(--app-border)] lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>
        <nav
          className="mt-6 flex flex-1 flex-col gap-1"
          onClick={() => setOpen(false)}
        >
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors ${isActive ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300" : "text-[var(--app-muted)] hover:bg-[var(--app-surface-subtle)] hover:text-[var(--app-text)]"}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-1">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold ${isActive ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300" : "text-[var(--app-muted)] hover:bg-[var(--app-surface-subtle)]"}`
            }
          >
            <Settings size={18} />
            <span>Settings</span>
          </NavLink>
        </div>
      </aside>
      {open && (
        <button
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
        />
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-[var(--app-border)] bg-[var(--app-surface)]/95 px-3 backdrop-blur md:px-6">
          <button
            className="grid size-9 place-items-center rounded-lg border border-[var(--app-border)] lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={21} />
          </button>
          <div className="hidden h-10 w-[min(360px,34vw)] items-center gap-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-3 text-[var(--app-muted)] md:flex">
            <Search size={17} />
            <input
              className="w-full border-0 bg-transparent text-sm outline-none placeholder:text-slate-400"
              placeholder="Search posts, media..."
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              className="grid size-9 place-items-center rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)]"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="relative grid size-9 place-items-center rounded-lg border border-[var(--app-border)]"
              onClick={() => navigate("/notifications")}
              aria-label="Notifications"
            >
              <Bell size={19} />
              <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full border-2 border-[var(--app-surface)] bg-pink-500" />
            </button>
            <Button
              className="hidden sm:inline-flex"
              onClick={() => navigate("/posts/new")}
            >
              <Plus size={17} />
              <span>Create post</span>
            </Button>
            <button
              className="hidden h-11 items-center gap-2 rounded-lg px-2 text-left sm:flex"
              onClick={() => navigate("/settings")}
            >
              <span className="grid size-8 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                P
              </span>
              <span className="hidden flex-col leading-none xl:flex">
                <strong className="text-xs">Personal workspace</strong>
                <small className="mt-1 text-[10px] text-[var(--app-muted)]">
                  Local owner
                </small>
              </span>
            </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1450px] px-3 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
