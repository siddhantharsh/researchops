import React, { useState } from 'react';
import { createProject } from '../api/projects';

export default function NewProjectModal({ onClose, onSuccess }) {
  const [formData, setFormData] = useState({ title: '', abstract: '', research_type: 'empirical', institution: '', tags: '', privacy_level: 'private' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = { ...formData, tags: formData.tags.split(',').map(t => t.trim()).filter(t => t) };
      await createProject(data);
      onSuccess();
    } catch(err) {
      setError(err.response?.data?.error || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(10,10,10,0.8)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
       <div className="hub-card" style={{ width: '100%', maxWidth: '500px', padding: '2rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '1.5rem' }}>Create New Project</h2>
          {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}
          
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
             <div>
               <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Title</label>
               <input className="search-input" style={{ width: '100%' }} value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
             </div>
             <div>
               <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Abstract</label>
               <textarea className="search-input" style={{ width: '100%', minHeight: '80px', fontFamily: 'inherit' }} value={formData.abstract} onChange={e => setFormData({...formData, abstract: e.target.value})} required minLength="10" />
             </div>
             <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ flex: 1 }}>
                   <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Research Type</label>
                   <select className="search-input" style={{ width: '100%', background: 'var(--bg-app)', color: 'var(--text-main)', border: '1px solid var(--border-light)' }} value={formData.research_type} onChange={e => setFormData({...formData, research_type: e.target.value})}>
                      <option value="empirical">Empirical</option>
                      <option value="review">Review</option>
                      <option value="case study">Case Study</option>
                      <option value="mixed">Mixed</option>
                   </select>
                </div>
                <div style={{ flex: 1 }}>
                   <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Institution</label>
                   <input className="search-input" style={{ width: '100%' }} value={formData.institution} onChange={e => setFormData({...formData, institution: e.target.value})} />
                </div>
             </div>
             <div>
               <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Tags (comma-separated)</label>
               <input className="search-input" style={{ width: '100%' }} value={formData.tags} onChange={e => setFormData({...formData, tags: e.target.value})} placeholder="e.g. AI, healthcare" />
             </div>
             <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Creating...' : 'Create Project'}</button>
             </div>
          </form>
       </div>
    </div>
  );
}
