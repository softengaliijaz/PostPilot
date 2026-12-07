import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Link2 } from 'lucide-react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

const platforms = [
  { id: 'facebook', name: 'Facebook', detail: 'Pages and post publishing', className: 'facebook' },
  { id: 'instagram', name: 'Instagram', detail: 'Feed and publishing', className: 'instagram' },
  { id: 'tiktok', name: 'TikTok', detail: 'Video publishing', className: 'tiktok' },
  { id: 'linkedin', name: 'LinkedIn', detail: 'Posts and company pages', className: 'linkedin' },
];

export default function ConnectedAccounts() {
  const { data = [] } = useQuery({ queryKey: ['accounts'], queryFn: async () => (await api.get('/accounts')).data.data });
  return <div>
    <PageHeader eyebrow="Workspace" title="Connected accounts" description="Manage social profiles available to PostPilot." />
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">{platforms.map((platform) => {
      const account = data.find((item) => item.platform === platform.id);
      const platformColors = { facebook:'bg-[#1877F2]', instagram:'bg-[#E1306C]', tiktok:'bg-[#111111] dark:bg-slate-700', linkedin:'bg-[#0A66C2]' };
      return <Card className="p-5" key={platform.id}>
        <div className="flex items-center justify-between"><span className={`grid size-10 place-items-center rounded-xl text-sm font-bold text-white ${platformColors[platform.id]}`}>{platform.name[0]}</span><Badge variant={account ? 'success' : 'neutral'}>{account ? 'Connected' : 'Not connected'}</Badge></div>
        <h2 className="mt-4 text-base font-bold">{platform.name}</h2><p className="mt-1 text-xs text-[var(--app-muted)]">{platform.detail}</p>
        {account ? <div className="mt-4 flex h-10 items-center gap-2 rounded-lg bg-emerald-50 px-3 text-xs text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"><CheckCircle2 size={16}/><span>{account.accountName}</span></div> : <div className="mt-4 flex h-10 items-center gap-2 rounded-lg bg-[var(--app-surface-subtle)] px-3 text-xs text-[var(--app-muted)]"><Link2 size={16}/><span>Coming soon</span></div>}
        <Button variant="secondary" className="mt-3 w-full" disabled>{account ? 'Disconnect' : 'Connect account'}</Button>
      </Card>;
    })}</div>
  </div>;
}
