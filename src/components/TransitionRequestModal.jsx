import React, { useState } from 'react';
import { requestTransition } from '../api/stages';

export default function TransitionRequestModal({ projectId, currentStageId, stages, onClose, onSuccess }) {
  const currentStage = stages.find(s => s.id === currentStageId);
  const nextStages = stages.filter(s => s.order_index > currentStage.order_index);
  
  const [toStageId, setToStageId] = useState(nextStages[0]?.id || '');
  const [note, setNote] = useState('');
  const [error, setError] = useState(null);
  const [missing, setMissing] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMissing([]);
    
    try {
      await requestTransition(projectId, { to_stage_id: toStageId, transition_note: note });
      onSuccess();
    } catch(err) {
      if (err.response?.status === 422) {
        setMissing(err.response.data.missing_requirements || []);
        setError('Cannot transition yet. Missing required artifacts for the target stage.');
      } else {
        setError(err.response?.data?.error || 'Failed to request transition');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(10,10,10,0.8)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
       <div className="hub-card" style={{ width: '100%', maxWidth: '500px', padding: '2rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '1.5rem' }}>Request Stage Transition</h2>
          
          <div style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
            Current stage: <strong style={{ color: 'var(--text-main)' }}>{currentStage.name}</strong>
          </div>
          
          {error && (
            <div style={{ padding: '1rem', background: 'var(--bg-app)', border: '1px solid var(--danger)', borderRadius: '4px', marginBottom: '1rem' }}>
              <strong style={{ color: 'var(--danger)', display: 'block', marginBottom: '0.5rem' }}>{error}</strong>
              {missing.length > 0 && (
                <>
                  <div style={{ marginBottom: '0.5rem', color: 'var(--text-main)', fontSize: '0.875rem' }}>Missing required artifacts for this stage:</div>
                  <ul style={{ color: 'var(--danger)', margin: 0, paddingLeft: '1.5rem' }}>
                    {missing.map((req, i) => <li key={i}>Missing artifact type: {req}</li>)}
                  </ul>
                </>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
             <div>
               <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Target Stage</label>
               <select className="search-input" style={{ width: '100%', background: 'var(--bg-app)', color: 'var(--text-main)' }} value={toStageId} onChange={e => setToStageId(e.target.value)} required>
                  {nextStages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
               </select>
             </div>
             
             <div>
               <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Transition Note</label>
               <textarea 
                  className="search-input" 
                  style={{ width: '100%', minHeight: '100px', fontFamily: 'inherit' }} 
                  placeholder="Explain why you are ready to transition..."
                  value={note} 
                  onChange={e => setNote(e.target.value)} 
                  required 
               />
             </div>
             
             <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={loading || !note || missing.length > 0}>{loading ? 'Submitting...' : 'Submit Request'}</button>
             </div>
          </form>
       </div>
    </div>
  );
}
