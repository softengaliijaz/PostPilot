import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';

export default function ContentCalendar() {
  const [cursor, setCursor] = useState(new Date());
  const [view, setView] = useState('month');
  const { data = [] } = useQuery({ queryKey: ['schedule'], queryFn: async () => (await api.get('/schedule')).data.data });
  const days = useMemo(() => {
    const year = cursor.getFullYear(), month = cursor.getMonth();
    const start = new Date(year, month, 1), offset = start.getDay();
    return Array.from({ length: 42 }, (_, index) => new Date(year, month, index - offset + 1));
  }, [cursor]);
  function shift(direction) { setCursor((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1)); }
  return <div>
    <PageHeader eyebrow="Planning" title="Content calendar" description="Plan and review scheduled content across all platforms." action={<Link className="primary-button" to="/posts/new"><Plus size={17}/>Create post</Link>} />
    <section className="panel calendar-panel">
      <div className="calendar-toolbar"><div><button className="icon-button" onClick={() => shift(-1)}><ChevronLeft size={18}/></button><button className="secondary-button" onClick={() => setCursor(new Date())}>Today</button><button className="icon-button" onClick={() => shift(1)}><ChevronRight size={18}/></button><h2>{cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2></div><div className="calendar-views">{['month','week','day'].map((item) => <button key={item} className={view === item ? 'active' : ''} onClick={() => setView(item)}>{item}</button>)}</div></div>
      {view !== 'month' && <div className="calendar-placeholder">The {view} view is available for scheduled content. Use month view to navigate dates.</div>}
      <div className="calendar-grid"><div className="calendar-weekdays">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day) => <span key={day}>{day}</span>)}</div><div className="calendar-days">{days.map((day) => {
        const scheduled = data.filter((item) => item.scheduledAt && new Date(item.scheduledAt).toDateString() === day.toDateString());
        return <div className={`calendar-day ${day.getMonth() !== cursor.getMonth() ? 'muted' : ''}`} key={day.toISOString()}><span className={day.toDateString() === new Date().toDateString() ? 'today' : ''}>{day.getDate()}</span>{scheduled.slice(0, 2).map((item) => <button className={`calendar-event ${item.status}`} key={item._id}>{item.postId?.title || 'Scheduled post'}</button>)}</div>;
      })}</div></div>
    </section>
  </div>;
}
