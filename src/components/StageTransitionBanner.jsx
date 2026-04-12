import React, { useState } from 'react';
import { approveTransition, rejectTransition } from '../api/stages';
import { timeAgo } from '../utils/format';

export default function StageTransitionBanner({ transition, userRole, stages, onResolved }) {
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [processing, setProcessing] = useState(false);

  if (!transition) return null;

  const handleApprove = async () => {
    setProcessing(true);
    try {
      await approveTransition(transition.project_id, transition.id);
      onResolved();
    } catch(e) { alert("Failed to approve"); setProcessing(false); }
  };

  const handleReject = async () => {
    if (!rejectNote) return alert("Note is required");
    setProcessing(true);
    try {
      await rejectTransition(transition.project_id, transition.id, { note: rejectNote });
      onResolved();
    } catch(e) { alert("Failed to reject"); setProcessing(false); }
  };

  const fromStage = stages.find(s => s.id === transition.from_stage_id)?.name;
  const toStage = stages.find(s => s.id === transition.to_stage_id)?.name;

  return (
    <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid var(--warning)', borderRadius: '8px', padding: '1rem', marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
      <div>
         <h4 style={{ color: 'var(--warning)', marginBottom: '0.25rem' }}>Stage Transition Requested</h4>
         <div style={{ color: 'var(--text-main)', marginBottom: '0.25rem' }}>
            <strong>{fromStage}</strong> → <strong>{toStage}</strong>
         </div>
         <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
           Requested by {transition.requested_by_name} • {timeAgo(transition.requested_at)}
         </div>
         <div style={{ background: 'var(--bg-card)', padding: '0.5rem', borderRadius: '4px', marginTop: '0.5rem', fontSize: '0.875rem', fontStyle: 'italic', color: 'var(--text-main)' }}>
           "{transition.transition_note}"
         </div>
      </div>
      
      <div>
        {(userRole === 'supervisor') ? (
           rejectMode ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'flex-end' }}>
                <textarea className="search-input" style={{ width: '300px', minHeight: '60px' }} placeholder="Rejection note..." value={rejectNote} onChange={e => setRejectNote(e.target.value)} autoFocus />
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="btn-secondary" onClick={() => { setRejectMode(false); setRejectNote(''); }} disabled={processing}>Cancel</button>
                  <button className="btn-primary" style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={handleReject} disabled={processing || !rejectNote}>Confirm Reject</button>
                </div>
              </div>
           ) : (
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button className="btn-secondary" onClick={() => setRejectMode(true)} disabled={processing}>Reject</button>
                <button className="btn-primary" onClick={handleApprove} disabled={processing}>{processing ? 'Processing...' : 'Approve'}</button>
              </div>
           )
        ) : (
           <div style={{ color: 'var(--warning)', fontWeight: '500' }}>Awaiting supervisor approval...</div>
        )}
      </div>
    </div>
  );
}
