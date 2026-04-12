import React, { useState, useEffect } from 'react';
import { getVersionReviews, createReview, updateReviewStatus, addComment, resolveComment, editComment, getReview } from '../api/reviews';
import { timeAgo } from '../utils/format';
import { useAuth } from '../context/AuthContext';

export default function ReviewPanel({ artifact, projectRole, onClose }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeReview, setActiveReview] = useState(null); 
  const v = artifact.current_version;

  const loadData = async () => {
    try {
      const revs = await getVersionReviews(artifact.id, v);
      setReviews(revs.data);
    } catch(e) {} finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, [artifact.id, v]);

  const handleStartReview = async () => {
     await createReview(artifact.id, v, {});
     loadData();
  };

  const myReview = reviews.find(r => r.reviewer_id === user.id);

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 60, display: 'flex', justifyContent: 'flex-end' }}>
       <div style={{ width: '100%', maxWidth: '450px', background: 'var(--bg-app)', height: '100%', display: 'flex', flexDirection: 'column', borderLeft: '1px solid var(--border-light)', boxShadow: '-5px 0 15px rgba(0,0,0,0.5)' }}>
          <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--text-main)' }}>{activeReview ? 'Review Details' : `Reviews - v${v}`}</h3>
            <button onClick={() => activeReview ? setActiveReview(null) : onClose()} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', fontSize: '1.25rem' }}>{activeReview ? '← Back' : '✕'}</button>
          </div>
          
          <div style={{ flex: 1, padding: '1rem', overflowY: 'auto' }}>
            {activeReview ? (
               <ReviewThread reviewId={activeReview} onClose={() => setActiveReview(null)} />
            ) : loading ? <p style={{ color: 'var(--text-tertiary)' }}>Loading reviews...</p> : (
               <>
                 {reviews.length === 0 && <p style={{ color: 'var(--text-tertiary)' }}>No reviews yet for this version.</p>}
                 {reviews.map(r => (
                   <div key={r.id} style={{ background: 'var(--bg-card)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', border: '1px solid var(--border-light)' }}>
                     <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                       <strong style={{ color: 'var(--text-main)' }}>{r.reviewer_name}</strong>
                       <span className="badge" style={{ background: r.status === 'approved' ? 'var(--success)' : r.status === 'in_progress' ? 'var(--primary)' : 'var(--warning)', color: 'white' }}>{r.status.toUpperCase()}</span>
                     </div>
                     {r.overall_comment && <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>"{r.overall_comment}"</p>}
                     
                     <div style={{ marginTop: '1rem' }}>
                        <button onClick={() => setActiveReview(r.id)} style={{ background: 'none', border: 'none', fontSize: '0.875rem', color: 'var(--primary)', cursor: 'pointer', padding: 0 }}>Open Detaled Thread →</button>
                     </div>
                   </div>
                 ))}
               </>
            )}
          </div>
          
          {!activeReview && <div style={{ padding: '1rem', borderTop: '1px solid var(--border-light)' }}>
            {!myReview && projectRole === 'supervisor' && (
               <button className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleStartReview}>Start Review</button>
            )}
          </div>}
       </div>
    </div>
  );
}

function ReviewThread({ reviewId, onClose }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [text, setText] = useState('');
  
  const loadThread = async () => {
    try {
      const res = await getReview(reviewId);
      setData(res.data);
    } catch(e) {}
  };
  
  useEffect(() => { loadThread(); }, [reviewId]);

  const handlePost = async (e) => {
    e.preventDefault();
    if (!text) return;
    await addComment(reviewId, { text });
    setText('');
    loadThread();
  };
  
  const handleResolve = async (cid) => {
    await resolveComment(cid);
    loadThread();
  };

  const handleFinish = async (status) => {
    const note = prompt("Overall comment (optional):");
    await updateReviewStatus(reviewId, { status, overall_comment: note });
    onClose();
  };

  if (!data) return <p style={{ color: 'var(--text-tertiary)' }}>Loading thread...</p>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ marginBottom: '1rem' }}>
        <strong style={{ color: 'var(--text-main)' }}>{data.reviewer_name}'s Review</strong>
        <span className="badge" style={{ marginLeft: '0.5rem', background: 'var(--bg-card)', border: '1px solid var(--border-light)', color: 'var(--text-main)' }}>{data.status}</span>
      </div>
      
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', paddingBottom: '1rem' }}>
         {data.comments?.map(c => {
           const canEdit = !c.is_resolved && c.author_id === user.id && (new Date() - new Date(c.created_at) < 15 * 60 * 1000);
           
           return (
             <div key={c.id} style={{ padding: '0.75rem', background: c.is_resolved ? 'rgba(0,0,0,0.2)' : 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: '8px', opacity: c.is_resolved ? 0.6 : 1 }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <strong style={{ color: 'var(--text-main)', fontSize: '0.875rem' }}>{c.author_name} {c.author_id === user.id && '(You)'}</strong>
                  <span style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>{timeAgo(c.created_at)}</span>
               </div>
               <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '0 0 0.5rem 0' }}>{c.text}</p>
               <div style={{ display: 'flex', gap: '0.5rem' }}>
                 {!c.is_resolved && (user.id === c.author_id || user.id === data.uploaded_by) && (
                   <button onClick={() => handleResolve(c.id)} style={{ background: 'none', border: 'none', color: 'var(--success)', fontSize: '0.75rem', cursor: 'pointer' }}>Resolve</button>
                 )}
                 {canEdit && (
                   <button onClick={() => {
                     const newText = prompt("Edit comment:", c.text);
                     if(newText && newText !== c.text) {
                        editComment(c.id, { text: newText }).then(() => loadThread());
                     }
                   }} style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.75rem', cursor: 'pointer' }}>Edit</button>
                 )}
                 {c.is_resolved && <span style={{ color: 'var(--success)', fontSize: '0.75rem' }}>✓ Resolved</span>}
               </div>
             </div>
           );
         })}
      </div>
      
      <form onSubmit={handlePost} style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
         <input className="search-input" style={{ flex: 1 }} placeholder="New comment..." value={text} onChange={e => setText(e.target.value)} />
         <button className="btn-primary" type="submit" disabled={!text}>Post</button>
      </form>
      
      {data.status === 'in_progress' && data.reviewer_id === user.id && (
        <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-light)', paddingTop: '1rem', display: 'flex', gap: '0.5rem' }}>
           <button className="btn-secondary" style={{ flex: 1 }} onClick={() => handleFinish('revision_requested')}>Request Changes</button>
           <button className="btn-primary" style={{ flex: 1, background: 'var(--success)', borderColor: 'var(--success)' }} onClick={() => handleFinish('approved')}>Approve</button>
        </div>
      )}
    </div>
  );
}
