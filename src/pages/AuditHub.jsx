import React, { useState, useEffect } from 'react';
import { ShieldCheck, Activity } from 'lucide-react';
import { getProjects } from '../api/projects';
import { verifyChain } from '../api/timeline';

export const AuditHub = () => {
   const [projects, setProjects] = useState([]);
   const [selectedProjectId, setSelectedProjectId] = useState('');
   const [verifying, setVerifying] = useState(false);
   const [result, setResult] = useState(null);

   useEffect(() => {
       getProjects().then(res => {
         setProjects(res.data);
         if (res.data.length > 0) setSelectedProjectId(res.data[0].id);
       }).catch(e => console.error(e));
   }, []);

   const handleVerify = async () => {
       if (!selectedProjectId) return;
       setVerifying(true);
       setResult(null);
       try {
           const res = await verifyChain(selectedProjectId);
           setResult(res.data);
       } catch(e) {
           setResult({ valid: false, broken_at_event_id: e.response?.data?.broken_at_event_id || 'Unknown' });
       } finally {
           setVerifying(false);
       }
   };

   return (
      <div style={{ paddingBottom: '4rem' }}>
          <header style={{ marginBottom: '3rem' }}>
             <h1 style={{ marginBottom: '0.5rem', fontFamily: 'var(--font-display)' }}>Audit & Compliance Hub</h1>
             <p style={{ color: 'var(--text-secondary)' }}>Review cryptographic proofs and audit logging for research projects.</p>
          </header>
          
          <div className="hub-card" style={{ marginBottom: '2rem', padding: '1.5rem', background: 'var(--bg-app)', border: '1px solid var(--border-light)' }}>
             <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Select Project</label>
             <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                 <select className="search-input" style={{ flex: 1, background: 'var(--bg-app)', color: 'var(--text-main)' }} value={selectedProjectId} onChange={(e) => { setSelectedProjectId(e.target.value); setResult(null); }}>
                     {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                 </select>
                 <button className="btn-primary" onClick={handleVerify} disabled={verifying || !selectedProjectId}>
                     <ShieldCheck size={16} /> {verifying ? 'Running...' : 'Verify Integrity'}
                 </button>
             </div>
          </div>

          {result && (
             <div className="hub-card" style={{ borderTop: result.valid ? '4px solid var(--success)' : '4px solid var(--danger)', padding: '2rem' }}>
                 {result.valid ? (
                     <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', color: 'var(--success)' }}>
                        <ShieldCheck size={32} />
                        <div>
                           <strong style={{ display: 'block', fontSize: '1.25rem', marginBottom: '0.25rem' }}>Chain Verified Intact</strong>
                           <span style={{ fontSize: '0.875rem', opacity: 0.9 }}>All SHA-256 hashes correspond securely. No tampering detected.</span>
                        </div>
                     </div>
                 ) : (
                     <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', color: 'var(--danger)' }}>
                        <Activity size={32} />
                        <div>
                           <strong style={{ display: 'block', fontSize: '1.25rem', marginBottom: '0.25rem' }}>Integrity Failure</strong>
                           <span style={{ fontSize: '0.875rem', opacity: 0.9 }}>Data mismatch detected. Broken at event ID: {result.broken_at_event_id}</span>
                        </div>
                     </div>
                 )}
             </div>
          )}
      </div>
   );
};
