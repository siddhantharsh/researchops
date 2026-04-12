import React, { useState, useEffect } from 'react';
import { getTimeline } from '../api/timeline';
import { getProjects } from '../api/projects';
import { useAuth } from '../context/AuthContext';
import { formatEventType, eventDotColor, timeAgo, truncateHash } from '../utils/format';

export default function Timeline() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    getProjects()
      .then(res => {
         setProjects(res.data);
         if (res.data.length > 0) {
             setSelectedProjectId(res.data[0].id);
         } else {
             setLoading(false);
         }
      })
      .catch(e => { setError('Failed to load projects'); setLoading(false); });
  }, []);

  useEffect(() => {
    if (!selectedProjectId) return;
    setLoading(true);
    getTimeline(selectedProjectId, { limit: 50 })
      .then(res => {
         const sorted = res.data.events.sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
         setEvents(sorted);
      })
      .catch(e => setError('Failed to load timeline events'))
      .finally(() => setLoading(false));
  }, [selectedProjectId]);

  return (
    <div className="hub-content-inner">
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', marginBottom: '0.5rem', fontSize: '1.5rem' }}>Project Timeline</h1>
        <p style={{ color: 'var(--text-tertiary)' }}>Immutable event log detailing cryptographic project modifications.</p>
      </header>
      
      <div className="hub-card" style={{ marginBottom: '2rem', padding: '1.5rem', background: 'var(--bg-app)', border: '1px solid var(--border-light)' }}>
         <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Select Project</label>
         <select className="search-input" style={{ width: '100%', background: 'var(--bg-app)', color: 'var(--text-main)' }} value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)}>
             {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
         </select>
      </div>

      {loading ? (
         <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>Loading timeline...</div>
      ) : error ? (
         <div style={{ color: 'var(--danger)' }}>{error}</div>
      ) : events.length === 0 ? (
         <div style={{ color: 'var(--text-tertiary)' }}>No events recorded yet.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
           {events.map(ev => (
             <div key={ev.id} className="hub-card" style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', padding: '1rem' }}>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: eventDotColor(ev.event_type), marginTop: '6px' }}></div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <strong style={{ color: 'var(--text-main)' }}>{formatEventType(ev.event_type)}</strong>
                    <span style={{ color: 'var(--text-tertiary)', fontSize: '0.875rem' }}>{timeAgo(ev.timestamp)}</span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                    {ev.actor_name} • {truncateHash(ev.hash)}
                  </div>
                  <div style={{ background: 'var(--bg-app)', padding: '0.5rem', borderRadius: '4px', fontSize: '0.875rem', color: 'var(--text-secondary)', fontFamily: 'monospace', overflowX: 'auto' }}>
                    {JSON.stringify(ev.details)}
                  </div>
                </div>
             </div>
           ))}
        </div>
      )}
    </div>
  );
}
