import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Upload, Trash2, FileImage } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

export default function MediaLibrary() {
  const inputRef = useRef(null);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['media', filter, search], queryFn: async () => (await api.get('/media', { params: { type: filter || undefined, search: search || undefined } })).data.data });
  const upload = useMutation({ mutationFn: (file) => { const form = new FormData(); form.append('file', file); return api.post('/media/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } }); }, onSuccess: () => { queryClient.invalidateQueries(['media']); toast.success('Media uploaded'); } });
  const remove = useMutation({ mutationFn: (id) => api.delete(`/media/${id}`), onSuccess: () => { queryClient.invalidateQueries(['media']); toast.success('Media deleted'); } });
  function handleFiles(event) { const file = event.target.files?.[0]; if (file) upload.mutate(file); event.target.value = ''; }
  return <div>
    <PageHeader eyebrow="Assets" title="Media library" description="Upload and organize images and videos." action={<Button onClick={() => inputRef.current?.click()}><Upload size={17}/>Upload media</Button>} />
    <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" onChange={handleFiles} hidden />
    <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row"><div className="flex rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] p-1">{[['','All'],['image','Images'],['video','Videos']].map(([value,label]) => <button className={`h-8 rounded-md px-3 text-xs font-bold ${filter === value ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'text-[var(--app-muted)]'}`} onClick={() => setFilter(value)} key={value}>{label}</button>)}</div><div className="flex h-10 items-center gap-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-[var(--app-muted)] sm:w-60"><Search size={16}/><input className="w-full bg-transparent text-sm outline-none" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search media"/></div></div>
    {isLoading ? <Card><div className="m-4 h-44 animate-pulse rounded-lg bg-[var(--app-surface-subtle)]"/></Card> : data.length ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{data.map((item) => <Card className="relative overflow-hidden" key={item._id}>{item.mimeType.startsWith('image/') ? <img className="h-44 w-full object-cover" src={item.storagePath} alt={item.originalName}/> : <div className="grid h-44 place-items-center bg-[var(--app-surface-subtle)]"><FileImage size={26}/></div>}<div className="flex flex-col gap-1 p-3"><strong className="truncate text-xs">{item.originalName}</strong><small className="text-[10px] text-[var(--app-muted)]">{(item.fileSize / 1024 / 1024).toFixed(2)} MB</small></div><Button variant="danger" size="sm" className="absolute right-2 top-2 size-8 px-0" onClick={() => remove.mutate(item._id)}><Trash2 size={15}/></Button></Card>)}</div> : <Card><EmptyState title="No media uploaded" description="Upload an image or video up to 25 MB." action={<Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}><Upload size={16}/>Upload media</Button>} /></Card>}
  </div>;
}
