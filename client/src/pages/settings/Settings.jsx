import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';

export default function Settings() {
  const [form, setForm] = useState(() => ({
    timezone: localStorage.getItem('postpilot-timezone') || 'Asia/Karachi',
    theme: localStorage.getItem('postpilot-theme') || 'system',
    emailNotifications: localStorage.getItem('postpilot-email-notifications') !== 'false',
    scheduleReminders: localStorage.getItem('postpilot-schedule-reminders') !== 'false',
  }));
  function save(event) {
    event.preventDefault();
    localStorage.setItem('postpilot-timezone', form.timezone);
    localStorage.setItem('postpilot-theme', form.theme);
    localStorage.setItem('postpilot-email-notifications', String(form.emailNotifications));
    localStorage.setItem('postpilot-schedule-reminders', String(form.scheduleReminders));
    const dark = form.theme === 'dark' || (form.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }
  return <div>
    <PageHeader eyebrow="Workspace" title="Settings" description="Manage your profile, security, timezone, and preferences." />
    <form className="settings-layout" onSubmit={save}>
      <section className="panel settings-card"><h2>Preferences</h2><label>Timezone<select value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })}><option>Asia/Karachi</option><option>UTC</option><option>Europe/London</option><option>America/New_York</option></select></label><label>Theme<select value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></label><label className="toggle-row"><span>Email notifications</span><input type="checkbox" checked={form.emailNotifications} onChange={(e) => setForm({ ...form, emailNotifications: e.target.checked })}/></label><label className="toggle-row"><span>Schedule reminders</span><input type="checkbox" checked={form.scheduleReminders} onChange={(e) => setForm({ ...form, scheduleReminders: e.target.checked })}/></label></section>
      <div className="settings-actions"><button className="primary-button" type="submit">Save changes</button></div>
    </form>
  </div>;
}
