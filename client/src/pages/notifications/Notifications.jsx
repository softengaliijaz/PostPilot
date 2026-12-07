import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';
import Card from '../../components/ui/Card';

export default function Notifications() {
  const queryClient = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ['notifications'], queryFn: async () => (await api.get('/notifications')).data.data });
  const markRead = useMutation({ mutationFn: (id) => api.patch(`/notifications/${id}/read`), onSuccess: () => queryClient.invalidateQueries(['notifications']) });
  return <div>
    <PageHeader eyebrow="Inbox" title="Notifications" description="Publishing and workspace updates." />
    <Card>{data.length ? <div>{data.map((item) => <button className={`flex w-full min-h-20 items-start gap-3 border-b border-[var(--app-border)] px-4 py-4 text-left last:border-b-0 ${item.read ? '' : 'bg-indigo-50/40 dark:bg-indigo-500/5'}`} key={item._id} onClick={() => markRead.mutate(item._id)}><span className={`mt-1.5 size-2 rounded-full ${item.read ? 'bg-slate-300 dark:bg-slate-600' : 'bg-indigo-600'}`}/><div><strong className="text-xs">{item.title}</strong><p className="mt-1 text-xs text-[var(--app-muted)]">{item.message}</p><small className="mt-1 block text-[10px] text-[var(--app-muted)]">{new Date(item.createdAt).toLocaleString()}</small></div></button>)}</div> : <EmptyState title="You're all caught up" description="Publishing reminders and account updates will appear here." />}</Card>
  </div>;
}
