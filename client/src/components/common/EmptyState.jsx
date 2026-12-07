import { Inbox } from 'lucide-react';

export default function EmptyState({ title = 'Nothing here yet', description = 'Create something to get started.', action }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center px-6 py-8 text-center">
      <div className="grid size-11 place-items-center rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-subtle)] text-[var(--app-muted)]"><Inbox size={22} /></div>
      <h3 className="mt-3 text-sm font-bold">{title}</h3><p className="mt-1 max-w-sm text-xs leading-5 text-[var(--app-muted)]">{description}</p>{action && <div className="mt-4">{action}</div>}
    </div>
  );
}
