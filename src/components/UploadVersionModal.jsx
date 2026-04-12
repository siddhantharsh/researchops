import React, { useState } from 'react';
import { uploadVersion } from '../api/artifacts';

export default function UploadVersionModal({ artifact, currentVersion, onClose, onSuccess }) {
  const [file, setFile] = useState(null);
  const [changeNote, setChangeNote] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const isV1 = currentVersion === 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return setError('File is required');
    if (!isV1 && !changeNote) return setError('Change note is required for new versions');
    setUploading(true);
    setError('');

    const data = new FormData();
    data.append('file', file);
    if (changeNote) data.append('change_note', changeNote);

    try {
      await uploadVersion(artifact.id, data);
      onSuccess();
    } catch(err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(10,10,10,0.8)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
       <div className="hub-card" style={{ width: '100%', maxWidth: '500px', padding: '2rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '1.5rem' }}>Upload Version {currentVersion + 1}</h2>
          
          <div style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
            Artifact: <strong style={{color: 'var(--text-main)'}}>{artifact.title}</strong>
          </div>
          
          {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}
          
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
             <div>
               <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>File</label>
               <input type="file" onChange={e => setFile(e.target.files[0])} required />
             </div>
             
             {!isV1 && (
               <div>
                 <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Change Note <span style={{ color: 'var(--danger)' }}>*</span></label>
                 <textarea 
                   className="search-input" 
                   style={{ width: '100%', minHeight: '80px', fontFamily: 'inherit' }} 
                   placeholder="Describe what changed in this version..."
                   value={changeNote} 
                   onChange={e => setChangeNote(e.target.value)} 
                   required
                 />
               </div>
             )}
             
             {uploading && <div style={{height: '4px', background: 'var(--primary)', width: '100%', borderRadius: '2px', animation: 'pulse 1.5s infinite'}}></div>}

             <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn-secondary" onClick={onClose} disabled={uploading}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={uploading || !file || (!isV1 && !changeNote)}>{uploading ? 'Uploading...' : 'Upload'}</button>
             </div>
          </form>
       </div>
    </div>
  );
}
