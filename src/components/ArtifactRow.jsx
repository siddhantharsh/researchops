import React, { useState } from 'react';
import { Lock, GitCompare } from 'lucide-react';
import { timeAgo } from '../utils/format';
import { downloadVersion, getArtifact } from '../api/artifacts';
import DiffViewer from './DiffViewer';

export default function ArtifactRow({ artifact, onUploadVersion, onReview }) {
  const [expanded, setExpanded] = useState(false);
  const [versions, setVersions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showDiff, setShowDiff] = useState(false);

  const toggleExpand = async () => {
    if (!expanded && !versions) {
      setLoading(true);
      try {
        const res = await getArtifact(artifact.id);
        setVersions(res.data.versions);
      } catch(e) {} finally { setLoading(false); }
    }
    setExpanded(!expanded);
  };
  
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: '8px', marginBottom: '1rem', overflow: 'hidden' }}>
      <div style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={toggleExpand}>
         <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
           <div style={{ width: '40px', height: '40px', borderRadius: '4px', background: 'var(--bg-app)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', flexShrink: 0 }}>
             {artifact.artifact_type === 'dataset' ? '📊' : artifact.artifact_type === 'code' ? '💻' : '📄'}
           </div>
           <div>
             <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
               {artifact.is_locked === 1 && <Lock size={14} color="var(--text-tertiary)" />}
               <strong style={{ color: 'var(--text-main)' }}>{artifact.title}</strong>
               {artifact.is_primary === 1 && <span className="badge" style={{ background: 'var(--primary)', color: 'white', padding: '2px 6px', fontSize: '0.7rem' }}>Primary</span>}
             </div>
             <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
               v{artifact.current_version} • {timeAgo(artifact.current_version_uploaded_at)} • {artifact.artifact_type}
             </div>
           </div>
         </div>
         <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
           {artifact.review_status && (
              <span className="badge" style={{ background: artifact.review_status === 'approved' ? 'var(--success)' : artifact.review_status === 'rejected' ? 'var(--danger)' : 'var(--warning)', color: 'white' }}>
                {artifact.review_status.replace('_', ' ').toUpperCase()}
              </span>
           )}
           <span style={{ color: 'var(--text-main)', userSelect: 'none' }}>{expanded ? '▲' : '▼'}</span>
         </div>
      </div>
      
      {expanded && (
        <div style={{ borderTop: '1px solid var(--border-light)', background: 'var(--bg-app)', padding: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: 0, maxWidth: '60%' }}>{artifact.description || 'No description provided.'}</p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
               <button className="btn-secondary" onClick={(e) => { e.stopPropagation(); onReview(artifact); }}>Reviews</button>
               {artifact.is_locked === 0 && <button className="btn-primary" onClick={(e) => { e.stopPropagation(); onUploadVersion(artifact); }}>New Version</button>}
            </div>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
             <h4 style={{ fontSize: '0.875rem', color: 'var(--text-main)', margin: 0 }}>Version History</h4>
             {versions && versions.length >= 2 && (
               <button
                 className="btn-secondary"
                 style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                 onClick={() => setShowDiff(true)}
               >
                 <GitCompare size={14} /> Compare Versions
               </button>
             )}
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-light)', color: 'var(--text-tertiary)', textAlign: 'left' }}>
                <th style={{ padding: '0.5rem' }}>Version</th>
                <th style={{ padding: '0.5rem' }}>Date</th>
                <th style={{ padding: '0.5rem' }}>Note</th>
                <th style={{ padding: '0.5rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" style={{ padding: '0.5rem', color: 'var(--text-tertiary)' }}>Loading history...</td></tr>
              ) : versions?.map(v => (
                <tr key={v.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                  <td style={{ padding: '0.5rem', color: 'var(--text-main)' }}>v{v.version_number}</td>
                  <td style={{ padding: '0.5rem', color: 'var(--text-secondary)' }}>{timeAgo(v.uploaded_at)}</td>
                  <td style={{ padding: '0.5rem', color: 'var(--text-secondary)' }}>{v.change_note || 'Initial upload'}</td>
                  <td style={{ padding: '0.5rem', textAlign: 'right' }}>
                     <a href={downloadVersion(artifact.id, v.version_number)} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', textDecoration: 'none' }}>Download</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showDiff && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: '90%', maxWidth: '900px', maxHeight: '90vh', overflow: 'auto', background: 'white', borderRadius: 'var(--radius-lg)', padding: '2rem' }}>
            <DiffViewer artifactId={artifact.id} versions={versions} onClose={() => setShowDiff(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
