import clsx from 'clsx';
export default function Card({ children, className }) {
  return <div className={clsx('rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[0_8px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.16)]', className)}>{children}</div>;
}
