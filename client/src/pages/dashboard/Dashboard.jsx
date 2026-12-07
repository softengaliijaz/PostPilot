import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Link2, Send, CalendarDays, CircleAlert, Plus, ArrowRight } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';

export default function Dashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: async () => (await api.get('/dashboard/overview')).data.data });
  const overview = data || {};
  const cards = [
    { label: 'Connected accounts', value: overview.totalConnectedAccounts ?? 0, icon: Link2, tone: 'blue' },
    { label: 'Published posts', value: overview.totalPublishedPosts ?? 0, icon: Send, tone: 'green' },
    { label: 'Scheduled posts', value: overview.scheduledPosts ?? 0, icon: CalendarDays, tone: 'violet' },
    { label: 'Failed posts', value: overview.failedPosts ?? 0, icon: CircleAlert, tone: 'amber' },
  ];
  const chartData = [{ name: 'Mon', posts: 0 }, { name: 'Tue', posts: 0 }, { name: 'Wed', posts: 0 }, { name: 'Thu', posts: 0 }, { name: 'Fri', posts: 0 }, { name: 'Sat', posts: 0 }, { name: 'Sun', posts: 0 }];
  return (
    <div>
      <PageHeader eyebrow="Workspace overview" title="Good to see you" description="Plan, publish, and review your social content." action={<Link to="/posts/new"><Button><Plus size={17}/>Create post</Button></Link>} />
      <section className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }, index) => {
          const tones = ['bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300','bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300','bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300','bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300'];
          return <Card className="flex min-h-24 items-center gap-3 p-4" key={label}><div className={`grid size-10 place-items-center rounded-xl ${tones[index]}`}><Icon size={19}/></div><div><p className="text-xs font-medium text-[var(--app-muted)]">{label}</p><strong className="mt-1 block text-2xl tracking-tight">{isLoading ? '—' : value}</strong></div></Card>;
        })}
      </section>
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.55fr)_340px]">
        <Card>
          <div className="flex min-h-16 items-center justify-between border-b border-[var(--app-border)] px-4"><div><h2 className="text-sm font-bold">Publishing activity</h2><p className="mt-1 text-xs text-[var(--app-muted)]">Database-backed activity for the current workspace</p></div><select className="h-9 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2 text-xs" aria-label="Chart period"><option>Last 7 days</option></select></div>
          <div className="h-64 px-2 py-4"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="activity" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.24}/><stop offset="95%" stopColor="#6366f1" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="var(--app-border)" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name" tick={{ fill: 'var(--app-muted)', fontSize: 11 }}/><YAxis allowDecimals={false} tick={{ fill: 'var(--app-muted)', fontSize: 11 }}/><Tooltip/><Area type="monotone" dataKey="posts" stroke="#6366f1" fill="url(#activity)"/></AreaChart></ResponsiveContainer></div>
        </Card>
        <Card>
          <div className="flex min-h-16 items-center border-b border-[var(--app-border)] px-4"><div><h2 className="text-sm font-bold">Platform overview</h2><p className="mt-1 text-xs text-[var(--app-muted)]">Connection status</p></div></div>
          {[
            ['Facebook','bg-[#1877F2]'],['Instagram','bg-[#E1306C]'],['TikTok','bg-[#111111]'],['LinkedIn','bg-[#0A66C2]']
          ].map(([platform,color]) => <div className="flex min-h-16 items-center gap-3 border-b border-[var(--app-border)] px-4 last:border-b-0" key={platform}><span className={`grid size-9 place-items-center rounded-lg text-xs font-bold text-white ${color}`}>{platform[0]}</span><div><strong className="text-xs">{platform}</strong><small className="mt-1 block text-[11px] text-[var(--app-muted)]">Not connected</small></div><Badge className="ml-auto">Coming soon</Badge></div>)}
        </Card>
      </section>
      <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex min-h-16 items-center justify-between border-b border-[var(--app-border)] px-4"><div><h2 className="text-sm font-bold">Upcoming posts</h2><p className="mt-1 text-xs text-[var(--app-muted)]">Next scheduled content</p></div><Link className="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-300" to="/calendar">View calendar <ArrowRight size={15}/></Link></div>
          <EmptyState title="No scheduled posts" description="Create a post and choose a future publishing time." action={<Link to="/posts/new"><Button variant="secondary" size="sm">Create a post</Button></Link>} />
        </Card>
        <Card>
          <div className="flex min-h-16 items-center border-b border-[var(--app-border)] px-4"><div><h2 className="text-sm font-bold">Recent activity</h2><p className="mt-1 text-xs text-[var(--app-muted)]">Latest publishing events</p></div></div>
          <EmptyState title="No publishing activity" description="Publishing events appear after posts are processed." />
        </Card>
      </section>
    </div>
  );
}
