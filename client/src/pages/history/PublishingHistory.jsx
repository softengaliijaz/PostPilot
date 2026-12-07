import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';

export default function PublishingHistory() {
  const { data = [] } = useQuery({ queryKey: ['publishingActivity'], queryFn: async () => (await api.get('/dashboard/activity')).data.data });
  return <div>
    <PageHeader eyebrow="Publishing" title="Publishing history" description="Review publishing attempts and their results." />
    <div className="panel">
      {data.length ? <div className="table-wrap"><table><thead><tr><th>Post</th><th>Platform</th><th>Status</th><th>Attempted</th><th>Error</th></tr></thead><tbody>{data.map((item) => <tr key={item._id}><td>{item.postId || 'Post'}</td><td>{item.platform}</td><td><span className={`status-badge ${item.status}`}>{item.status}</span></td><td>{new Date(item.attemptedAt).toLocaleString()}</td><td>{item.errorMessage || '—'}</td></tr>)}</tbody></table></div> : <EmptyState title="No publishing history" description="Posts published or attempted by connected integrations will appear here." />}
    </div>
  </div>;
}
