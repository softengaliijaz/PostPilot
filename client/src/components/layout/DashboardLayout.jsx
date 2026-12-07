import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ListChecks, CalendarDays, Users, Image, History,
  BarChart3, Bell, Settings, Menu, X, Search, Plus,
} from 'lucide-react';

const nav = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/posts', label: 'Posts', icon: ListChecks },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/accounts', label: 'Accounts', icon: Users },
  { to: '/media', label: 'Media Library', icon: Image },
  { to: '/history', label: 'Publishing History', icon: History },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
];

export default function DashboardLayout() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <button className="brand" onClick={() => navigate('/dashboard')}><span className="brand-mark">P</span>PostPilot</button>
          <button className="icon-button sidebar-close" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={20} /></button>
        </div>
        <nav className="side-nav" onClick={() => setOpen(false)}>
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><Settings size={18} /><span>Settings</span></NavLink>
        </div>
      </aside>
      {open && <button className="sidebar-backdrop" onClick={() => setOpen(false)} aria-label="Close navigation" />}
      <div className="main-shell">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={21} /></button>
          <div className="global-search"><Search size={17} /><input placeholder="Search posts, media..." /></div>
          <div className="header-actions">
            <button className="icon-button notification-button" onClick={() => navigate('/notifications')} aria-label="Notifications"><Bell size={19} /><span /></button>
            <button className="create-button" onClick={() => navigate('/posts/new')}><Plus size={17} /><span>Create post</span></button>
            <button className="profile-button" onClick={() => navigate('/settings')}>
              <span className="avatar">P</span>
              <span className="profile-copy"><strong>Personal workspace</strong><small>Local owner</small></span>
            </button>
          </div>
        </header>
        <main className="page-area"><Outlet /></main>
      </div>
    </div>
  );
}
