import React, { useState, useEffect } from 'react';
import { getWorkspaceComments, postWorkspaceComment } from '../api/workspace';
import { timeAgo } from '../utils/format';

const WorkspaceComments = ({ projectId, selectedText, onCommentAdded }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchComments = async () => {
    try {
      const res = await getWorkspaceComments(projectId);
      setComments(res.data);
    } catch(e) {} finally { setLoading(false); }
  };

  useEffect(() => {
    fetchComments();
  }, [projectId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await postWorkspaceComment(projectId, {
        selected_text: selectedText,
        comment: newComment
      });
      setComments([res.data, ...comments]);
      setNewComment('');
      if (onCommentAdded) onCommentAdded();
    } catch(e) {
      console.error(e);
    }
  };

  return (
    <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', height: '600px', display: 'flex', flexDirection: 'column' }}>
      <h3 style={{ marginBottom: '1rem' }}>Feedback & Discussion</h3>

      {selectedText && (
        <div style={{ background: '#FEF3C7', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem', borderLeft: '3px solid #F59E0B' }}>
          <p style={{ fontSize: '0.8rem', color: '#92400E', fontWeight: 600, marginBottom: '0.25rem' }}>Quoted Text:</p>
          <p style={{ fontSize: '0.875rem', color: '#92400E', fontStyle: 'italic', margin: 0 }}>"{selectedText}"</p>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ marginBottom: '1.5rem' }}>
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Leave a comment on the draft..."
          style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-strong)', fontSize: '0.875rem', resize: 'vertical', minHeight: '80px' }}
        />
        <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem', width: '100%', justifyContent: 'center' }}>
          Post Comment
        </button>
      </form>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }} className="no-scrollbar">
        {loading ? <p>Loading...</p> : comments.length === 0 ? <p style={{ color: 'var(--text-tertiary)', textAlign: 'center', marginTop: '2rem' }}>No comments yet.</p> : comments.map(c => (
          <div key={c.id} style={{ padding: '1rem', background: 'var(--bg-app)', borderRadius: '6px', border: '1px solid var(--border-light)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <strong style={{ fontSize: '0.875rem' }}>{c.author_name}</strong>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{timeAgo(c.created_at)}</span>
            </div>
            {c.selected_text && (
              <div style={{ background: 'white', padding: '0.5rem', borderLeft: '2px solid var(--border-strong)', marginBottom: '0.5rem', fontSize: '0.8rem', fontStyle: 'italic', color: 'var(--text-secondary)' }}>
                "{c.selected_text}"
              </div>
            )}
            <p style={{ fontSize: '0.875rem', margin: 0 }}>{c.comment}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WorkspaceComments;
