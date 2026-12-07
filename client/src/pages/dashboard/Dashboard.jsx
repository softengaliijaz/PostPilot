import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Link2, Send, CalendarDays, CircleAlert, Plus, ArrowRight } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';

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
      <PageHeader eyebrow="Workspace overview" title="Good to see you" description="Plan, publish, and review your social content." action={<Link className="primary-button" to="/posts/new"><Plus size={17} />Create post</Link>} />
      <section className="stat-grid">
        {cards.map(({ label, value, icon: Icon, tone }) => <article className="stat-card" key={label}><div className={`stat-icon ${tone}`}><Icon size={19} /></div><div><p>{label}</p><strong>{isLoading ? '—' : value}</strong></div></article>)}
      </section>
      <section className="dashboard-grid">
        <article className="panel chart-panel">
          <div className="panel-header"><div><h2>Publishing activity</h2><p>Database-backed activity for the current workspace</p></div><select aria-label="Chart period"><option>Last 7 days</option></select></div>
          <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="activity" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#635bff" stopOpacity={0.24}/><stop offset="95%" stopColor="#635bff" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Area type="monotone" dataKey="posts" stroke="#635bff" fill="url(#activity)" /></AreaChart></ResponsiveContainer></div>
        </article>
        <article className="panel">
          <div className="panel-header"><div><h2>Platform overview</h2><p>Connection status</p></div></div>
          {['Facebook', 'Instagram', 'TikTok', 'LinkedIn'].map((platform) => <div className="platform-row" key={platform}><span className={`platform-dot ${platform.toLowerCase()}`}>{platform[0]}</span><div><strong>{platform}</strong><small>Not connected</small></div><span className="status-pill">Coming soon</span></div>)}
        </article>
      </section>
      <section className="dashboard-grid lower-grid">
        <article className="panel">
          <div className="panel-header"><div><h2>Upcoming posts</h2><p>Next scheduled content</p></div><Link className="text-link" to="/calendar">View calendar <ArrowRight size={15}/></Link></div>
          <EmptyState title="No scheduled posts" description="Create a post and choose a future publishing time." action={<Link className="secondary-button" to="/posts/new">Create a post</Link>} />
        </article>
        <article className="panel">
          <div className="panel-header"><div><h2>Recent activity</h2><p>Latest publishing events</p></div></div>
          <EmptyState title="No publishing activity" description="Publishing events appear after posts are processed." />
        </article>
      </section>
    </div>
  );
}
