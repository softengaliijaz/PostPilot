export default function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="mb-6 flex min-h-16 flex-wrap items-start justify-between gap-4">
      <div>
        <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-indigo-600 dark:text-indigo-400">
          {eyebrow}
        </div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 text-sm text-[var(--app-muted)]">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
