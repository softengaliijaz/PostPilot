import { useQuery } from '@tanstack/react-query';
import { BarChart3, CircleCheck, CircleAlert, Zap } from 'lucide-react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';

export default function Analytics() {
  const { data = {}, isLoading } = useQuery({ queryKey: ['analytics'], queryFn: async () => (await api.get('/analytics/overview')).data.data });
  const cards = [
    { label: 'Total posts', value: data.totalPosts || 0, icon: BarChart3 },
    { label: 'Published attempts', value: data.publishedAttempts || 0, icon: CircleCheck },
    { label: 'Failed attempts', value: data.failedAttempts || 0, icon: CircleAlert },
    { label: 'Success rate', value: `${data.successRate || 0}%`, icon: Zap },
  ];
  return <div>
    <PageHeader eyebrow="Performance" title="Analytics" description="Database-backed publishing performance for this workspace." />
    <div className="stat-grid">{cards.map(({ label, value, icon: Icon }) => <article className="stat-card" key={label}><div className="stat-icon blue"><Icon size={19}/></div><div><p>{label}</p><strong>{isLoading ? '—' : value}</strong></div></article>)}</div>
    <section className="dashboard-grid"><article className="panel analytics-placeholder"><h2>Publishing activity</h2><p>No publishing attempts have been recorded.</p></article><article className="panel analytics-placeholder"><h2>Social engagement</h2><p>Platform engagement metrics require an approved social media integration.</p></article></section>
  </div>;
}
