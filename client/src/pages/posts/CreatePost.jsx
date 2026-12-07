import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';

export default function CreatePost() {
  const { id } = useParams();
  const { data: existing, isLoading } = useQuery({ queryKey: ['post', id], enabled: Boolean(id), queryFn: async () => (await api.get(`/posts/${id}`)).data.data });
  if (id && isLoading) return <div className="app-loading">Loading post...</div>;
  if (id && existing) return <PostEditor key={existing._id} id={id} initialPost={existing} />;
  return <PostEditor id={null} initialPost={null} />;
}

function PostEditor({ id, initialPost }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => initialPost ? {
    title: initialPost.title || '',
    caption: initialPost.caption || '',
    status: initialPost.status || 'draft',
    scheduledAt: initialPost.scheduledAt ? new Date(initialPost.scheduledAt).toISOString().slice(0, 16) : '',
    selectedPlatforms: initialPost.selectedPlatforms || [],
  } : { title: '', caption: '', status: 'draft', scheduledAt: '', selectedPlatforms: [] });
  const [saving, setSaving] = useState(false);

  function update(field, value) { setForm((current) => ({ ...current, [field]: value })); }
  async function save(status) {
    setSaving(true);
    try {
      const payload = { ...form, status, scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null };
      const response = id ? await api.put(`/posts/${id}`, payload) : await api.post('/posts', payload);
      if (status === 'scheduled' && form.scheduledAt) await api.post('/schedule', { postId: response.data.data._id, scheduledAt: payload.scheduledAt });
      toast.success(status === 'draft' ? 'Draft saved' : 'Post scheduled');
      navigate('/posts');
    } catch (error) { toast.error(error.response?.data?.message || 'Unable to save post'); }
    finally { setSaving(false); }
  }

  return (
    <div>
      <PageHeader eyebrow="Post editor" title={id ? 'Edit post' : 'Create post'} description="Prepare your content and publishing preferences." />
      <div className="editor-layout">
        <section className="panel editor-form">
          <label>Post title<input value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="Internal title" /></label>
          <label>Caption<textarea rows={9} value={form.caption} onChange={(e) => update('caption', e.target.value)} placeholder="Write your post caption..." /></label>
          <div className="platform-selector"><div><strong>Platforms</strong><small>Future integrations will use these selections</small></div>{['facebook','instagram','tiktok','linkedin'].map((platform) => {
            const selected = form.selectedPlatforms.includes(platform);
            return <button type="button" className={selected ? 'selected' : ''} key={platform} onClick={() => update('selectedPlatforms', selected ? form.selectedPlatforms.filter((item) => item !== platform) : [...form.selectedPlatforms, platform])}>{platform}</button>;
          })}</div>
        </section>
        <aside className="panel editor-options">
          <h2>Publishing</h2>
          <label>Schedule date and time<input type="datetime-local" value={form.scheduledAt} onChange={(e) => update('scheduledAt', e.target.value)} /></label>
          <div className="option-note">Phase 1 records scheduled posts only. External publishing begins in a later approved phase.</div>
          <button className="primary-button full-button" disabled={saving} onClick={() => save(form.scheduledAt ? 'scheduled' : 'draft')}>{saving ? 'Saving...' : form.scheduledAt ? 'Schedule post' : 'Save draft'}</button>
          <button className="secondary-button full-button" disabled={saving} onClick={() => save('draft')}>Save as draft</button>
        </aside>
      </div>
    </div>
  );
}
