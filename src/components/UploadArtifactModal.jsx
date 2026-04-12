// UploadArtifactModal.jsx
import React, { useState } from 'react';
import { createArtifact } from '../api/artifacts';

export default function UploadArtifactModal({ projectId, stages, onClose, onSuccess }) {
  const [formData, setFormData] = useState({ title: '', description: '', artifact_type: 'dataset', stage_id: stages[0]?.id || '', tags: '', is_primary: false });
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return setError('File is required');
    setUploading(true);
    setError('');

    const data = new FormData();
    data.append('file', file);
    data.append('title', formData.title);
    data.append('description', formData.description);
    data.append('artifact_type', formData.artifact_type);
    data.append('stage_id', formData.stage_id);
    data.append('tags', formData.tags ? JSON.stringify(formData.tags.split(',').map(t=>t.trim())) : '[]');
    data.append('is_primary', formData.is_primary);

    try {
      await createArtifact(projectId, data);
      onSuccess();
    } catch(err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(10,10,10,0.8)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
       <div className="hub-card" style={{ width: '100%', maxWidth: '500px', padding: '2rem', maxHeight: '90vh', overflowY: 'auto' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '1.5rem' }}>Upload Artifact</h2>
          {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}
          
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
             <div>
               <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>File</label>
               <input type="file" onChange={e => setFile(e.target.files[0])} required />
             </div>
             
             <div>
               <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Title</label>
               <input className="search-input" style={{ width: '100%' }} value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
             </div>
             <div>
               <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Description</label>
               <textarea className="search-input" style={{ width: '100%', minHeight: '60px' }} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
             </div>
             
             <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ flex: 1 }}>
                   <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Type</label>
                   <select className="search-input" style={{ width: '100%', background: 'var(--bg-app)', color: 'var(--text-main)' }} value={formData.artifact_type} onChange={e => setFormData({...formData, artifact_type: e.target.value})}>
                     <option value="dataset">Dataset</option>
                     <option value="code">Code</option>
                     <option value="draft">Draft</option>
                     <option value="image">Image</option>
                     <option value="log">Log</option>
                     <option value="presentation">Presentation</option>
                     <option value="other">Other</option>
                   </select>
                </div>
                <div style={{ flex: 1 }}>
                   <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Stage</label>
                   <select className="search-input" style={{ width: '100%', background: 'var(--bg-app)', color: 'var(--text-main)' }} value={formData.stage_id} onChange={e => setFormData({...formData, stage_id: e.target.value})}>
                     {stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                   </select>
                </div>
             </div>
             
             <div>
               <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Tags (comma-separated)</label>
               <input className="search-input" style={{ width: '100%' }} value={formData.tags} onChange={e => setFormData({...formData, tags: e.target.value})} />
             </div>
             
             <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
               <input type="checkbox" checked={formData.is_primary} onChange={e => setFormData({...formData, is_primary: e.target.checked})} />
               This is the primary output of this stage
             </label>
             
             {uploading && <div style={{height: '4px', background: 'var(--primary)', width: '100%', borderRadius: '2px', animation: 'pulse 1.5s infinite'}}></div>}

             <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn-secondary" onClick={onClose} disabled={uploading}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={uploading || !file}>{uploading ? 'Uploading...' : 'Upload'}</button>
             </div>
          </form>
       </div>
    </div>
  );
}
