import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

export default function ContentCalendar() {
  const [cursor, setCursor] = useState(new Date());
  const [view, setView] = useState('month');
  const { data = [] } = useQuery({ queryKey: ['schedule'], queryFn: async () => (await api.get('/schedule')).data.data });
  const days = useMemo(() => {
    const year = cursor.getFullYear(), month = cursor.getMonth();
    const start = new Date(year, month, 1), offset = start.getDay();
    return Array.from({ length: 42 }, (_, index) => new Date(year, month, index - offset + 1));
  }, [cursor]);
  function shift(direction) { setCursor((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1)); }
  return <div>
    <PageHeader eyebrow="Planning" title="Content calendar" description="Plan and review scheduled content across all platforms." action={<Link to="/posts/new"><Button><Plus size={17}/>Create post</Button></Link>} />
    <Card className="overflow-hidden">
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--app-border)] p-3 sm:flex-row sm:items-center"><div className="flex flex-wrap items-center gap-2"><Button variant="secondary" size="sm" className="size-8 px-0" onClick={() => shift(-1)}><ChevronLeft size={18}/></Button><Button variant="secondary" size="sm" onClick={() => setCursor(new Date())}>Today</Button><Button variant="secondary" size="sm" className="size-8 px-0" onClick={() => shift(1)}><ChevronRight size={18}/></Button><h2 className="ml-1 text-sm font-bold">{cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2></div><div className="flex rounded-lg border border-[var(--app-border)] p-1">{['month','week','day'].map((item) => <button key={item} className={`h-8 rounded-md px-3 text-xs font-bold capitalize ${view === item ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'text-[var(--app-muted)]'}`} onClick={() => setView(item)}>{item}</button>)}</div></div>
      {view !== 'month' && <div className="m-3 rounded-lg bg-[var(--app-surface-subtle)] p-3 text-xs text-[var(--app-muted)]">The {view} view is available for scheduled content. Use month view to navigate dates.</div>}
      <div className="min-w-0"><div className="grid grid-cols-7 border-b border-[var(--app-border)]">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day) => <span className="h-9 px-2 pt-2 text-[10px] font-bold uppercase text-[var(--app-muted)]" key={day}>{day}</span>)}</div><div className="grid grid-cols-7">{days.map((day) => {
        const scheduled = data.filter((item) => item.scheduledAt && new Date(item.scheduledAt).toDateString() === day.toDateString());
        return <div className={`min-h-20 border-b border-r border-[var(--app-border)] p-1.5 sm:min-h-28 ${day.getMonth() !== cursor.getMonth() ? 'text-slate-400' : ''}`} key={day.toISOString()}><span className={`grid size-6 place-items-center rounded-full text-[11px] ${day.toDateString() === new Date().toDateString() ? 'bg-indigo-600 text-white' : ''}`}>{day.getDate()}</span>{scheduled.slice(0, 2).map((item) => <button className="mt-1 h-6 w-full truncate rounded-md bg-violet-50 px-1.5 text-left text-[9px] font-bold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300" key={item._id}>{item.postId?.title || 'Scheduled post'}</button>)}</div>;
      })}</div></div>
    </Card>
  </div>;
}
