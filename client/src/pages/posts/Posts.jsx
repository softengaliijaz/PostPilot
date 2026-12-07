import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Copy, Edit3, Trash2, Plus, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';

export default function Posts() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['posts', status, search], queryFn: async () => (await api.get('/posts', { params: { status: status || undefined, search: search || undefined } })).data.data });
  const remove = useMutation({ mutationFn: (id) => api.delete(`/posts/${id}`), onSuccess: () => { queryClient.invalidateQueries(['posts']); toast.success('Post deleted'); } });
  const duplicate = useMutation({ mutationFn: (id) => api.post(`/posts/${id}/duplicate`), onSuccess: () => { queryClient.invalidateQueries(['posts']); toast.success('Post duplicated'); } });
  return (
    <div>
      <PageHeader eyebrow="Content" title="Posts" description="Create, organize, and manage all of your content." action={<Link to="/posts/new"><Button><Plus size={17}/>Create post</Button></Link>} />
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row">
        <div className="flex overflow-x-auto rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] p-1">{[['', 'All'], ['draft', 'Draft'], ['scheduled', 'Scheduled'], ['published', 'Published'], ['failed', 'Failed']].map(([value, label]) => <button key={value} className={`h-8 shrink-0 rounded-md px-3 text-xs font-bold ${status === value ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'text-[var(--app-muted)]'}`} onClick={() => setStatus(value)}>{label}</button>)}</div>
        <div className="flex h-10 items-center gap-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-[var(--app-muted)] sm:w-60"><Search size={16}/><input className="w-full bg-transparent text-sm outline-none" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search posts"/></div>
      </div>
      {isLoading ? <Card><div className="m-4 h-44 animate-pulse rounded-lg bg-[var(--app-surface-subtle)]"/></Card> : data?.length ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">{data.map((post) => {
          const variant = post.status === 'published' ? 'success' : post.status === 'failed' ? 'danger' : post.status === 'scheduled' ? 'warning' : post.status === 'processing' ? 'info' : 'neutral';
          return <Card className="overflow-hidden" key={post._id}>
          <div className="grid h-32 place-items-center bg-gradient-to-br from-indigo-50 to-slate-100 text-xs text-[var(--app-muted)] dark:from-indigo-500/10 dark:to-slate-800"><span>{post.media?.length ? 'Media attached' : 'No media'}</span></div>
          <div className="p-4"><div className="flex items-center justify-between"><Badge variant={variant}>{post.status}</Badge><small className="text-[10px] text-[var(--app-muted)]">{new Date(post.updatedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</small></div>
            <h3 className="mt-3 text-sm font-bold">{post.title || 'Untitled post'}</h3><p className="mt-1 h-10 overflow-hidden text-xs leading-5 text-[var(--app-muted)]">{post.caption || 'No caption added.'}</p>
            <div className="mt-3 flex justify-end gap-2"><Link className="grid size-9 place-items-center rounded-lg border border-[var(--app-border)]" to={`/posts/${post._id}/edit`} aria-label="Edit post"><Edit3 size={16}/></Link><Button variant="ghost" size="sm" className="size-9 px-0" onClick={() => duplicate.mutate(post._id)} aria-label="Duplicate post"><Copy size={16}/></Button><Button variant="ghost" size="sm" className="size-9 px-0 text-red-600" onClick={() => { if (window.confirm('Delete this post?')) remove.mutate(post._id); }} aria-label="Delete post"><Trash2 size={16}/></Button></div>
          </div>
        </Card>; })}</div>
      ) : <Card><EmptyState title="No posts found" description={status ? `No ${status} posts are available.` : 'Your first post will appear here.'} action={<Link to="/posts/new"><Button variant="secondary" size="sm">Create post</Button></Link>} /></Card>}
    </div>
  );
}
