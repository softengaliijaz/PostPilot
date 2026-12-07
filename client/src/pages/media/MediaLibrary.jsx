import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Upload, Trash2, FileImage } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';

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
    <PageHeader eyebrow="Assets" title="Media library" description="Upload and organize images and videos." action={<button className="primary-button" onClick={() => inputRef.current?.click()}><Upload size={17}/>Upload media</button>} />
    <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" onChange={handleFiles} hidden />
    <div className="toolbar"><div className="tabs">{[['','All'],['image','Images'],['video','Videos']].map(([value,label]) => <button className={filter === value ? 'active' : ''} onClick={() => setFilter(value)} key={value}>{label}</button>)}</div><div className="search-field"><Search size={16}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search media"/></div></div>
    {isLoading ? <div className="panel"><div className="skeleton-row"/></div> : data.length ? <div className="media-grid">{data.map((item) => <article className="media-card panel" key={item._id}>{item.mimeType.startsWith('image/') ? <img src={item.storagePath} alt={item.originalName}/> : <div className="video-preview"><FileImage size={26}/></div>}<div className="media-card-copy"><strong>{item.originalName}</strong><small>{(item.fileSize / 1024 / 1024).toFixed(2)} MB</small></div><button className="icon-button danger media-delete" onClick={() => remove.mutate(item._id)}><Trash2 size={15}/></button></article>)}</div> : <div className="panel"><EmptyState title="No media uploaded" description="Upload an image or video up to 25 MB." action={<button className="secondary-button" onClick={() => inputRef.current?.click()}><Upload size={16}/>Upload media</button>} /></div>}
  </div>;
}
