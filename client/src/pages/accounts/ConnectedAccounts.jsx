import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Link2 } from 'lucide-react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';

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
    <div className="account-grid">{platforms.map((platform) => {
      const account = data.find((item) => item.platform === platform.id);
      return <article className="account-card panel" key={platform.id}>
        <div className="account-card-head"><span className={`platform-logo ${platform.className}`}>{platform.name[0]}</span><span className={`status-pill ${account ? 'connected' : ''}`}>{account ? 'Connected' : 'Not connected'}</span></div>
        <h2>{platform.name}</h2><p>{platform.detail}</p>
        {account ? <div className="account-info"><CheckCircle2 size={16}/><span>{account.accountName}</span></div> : <div className="coming-soon"><Link2 size={16}/><span>Coming soon</span></div>}
        <button className="secondary-button full-button" disabled>{account ? 'Disconnect' : 'Connect account'}</button>
      </article>;
    })}</div>
  </div>;
}
