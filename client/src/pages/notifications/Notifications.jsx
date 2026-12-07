import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';

export default function Notifications() {
  const queryClient = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ['notifications'], queryFn: async () => (await api.get('/notifications')).data.data });
  const markRead = useMutation({ mutationFn: (id) => api.patch(`/notifications/${id}/read`), onSuccess: () => queryClient.invalidateQueries(['notifications']) });
  return <div>
    <PageHeader eyebrow="Inbox" title="Notifications" description="Publishing and workspace updates." />
    <div className="panel">{data.length ? <div className="notification-list">{data.map((item) => <button className={`notification-row ${item.read ? '' : 'unread'}`} key={item._id} onClick={() => markRead.mutate(item._id)}><span className="notification-dot"/><div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()}</small></div></button>)}</div> : <EmptyState title="You're all caught up" description="Publishing reminders and account updates will appear here." />}</div>
  </div>;
}
