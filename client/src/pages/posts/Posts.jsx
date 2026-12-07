import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Copy, Edit3, Trash2, Plus, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';

export default function Posts() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['posts', status, search], queryFn: async () => (await api.get('/posts', { params: { status: status || undefined, search: search || undefined } })).data.data });
  const remove = useMutation({ mutationFn: (id) => api.delete(`/posts/${id}`), onSuccess: () => { queryClient.invalidateQueries(['posts']); toast.success('Post deleted'); } });
  const duplicate = useMutation({ mutationFn: (id) => api.post(`/posts/${id}/duplicate`), onSuccess: () => { queryClient.invalidateQueries(['posts']); toast.success('Post duplicated'); } });
  return (
    <div>
      <PageHeader eyebrow="Content" title="Posts" description="Create, organize, and manage all of your content." action={<Link className="primary-button" to="/posts/new"><Plus size={17}/>Create post</Link>} />
      <div className="toolbar">
        <div className="tabs">{[['', 'All'], ['draft', 'Draft'], ['scheduled', 'Scheduled'], ['published', 'Published'], ['failed', 'Failed']].map(([value, label]) => <button key={value} className={status === value ? 'active' : ''} onClick={() => setStatus(value)}>{label}</button>)}</div>
        <div className="search-field"><Search size={16}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search posts"/></div>
      </div>
      {isLoading ? <div className="panel"><div className="skeleton-row" /></div> : data?.length ? (
        <div className="post-grid">{data.map((post) => <article className="post-card" key={post._id}>
          <div className="post-media"><span>{post.media?.length ? 'Media attached' : 'No media'}</span></div>
          <div className="post-card-body">          <div className="post-card-top"><span className={`status-badge ${post.status}`}>{post.status}</span><small>{new Date(post.updatedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</small></div>
            <h3>{post.title || 'Untitled post'}</h3><p>{post.caption || 'No caption added.'}</p>
            <div className="card-actions"><Link className="icon-button" to={`/posts/${post._id}/edit`} aria-label="Edit post"><Edit3 size={16}/></Link><button className="icon-button" onClick={() => duplicate.mutate(post._id)} aria-label="Duplicate post"><Copy size={16}/></button><button className="icon-button danger" onClick={() => remove.mutate(post._id)} aria-label="Delete post"><Trash2 size={16}/></button></div>
          </div>
        </article>)}</div>
      ) : <div className="panel"><EmptyState title="No posts found" description={status ? `No ${status} posts are available.` : 'Your first post will appear here.'} action={<Link className="secondary-button" to="/posts/new">Create post</Link>} /></div>}
    </div>
  );
}
