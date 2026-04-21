import React, { useState } from 'react';
import { GitCompare, ArrowLeft, ArrowRight, X } from 'lucide-react';
import { getVersionDiff } from '../api/artifacts';
import { formatBytes } from '../utils/format';

export default function DiffViewer({ artifactId, versions, onClose }) {
  const [v1, setV1] = useState(versions.length >= 2 ? versions[versions.length - 2].version_number : '');
  const [v2, setV2] = useState(versions.length >= 1 ? versions[versions.length - 1].version_number : '');
  const [diffResult, setDiffResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleCompare = async () => {
    if (!v1 || !v2 || v1 === v2) return;
    setLoading(true);
    setError(null);
    setDiffResult(null);
    try {
      const res = await getVersionDiff(artifactId, v1, v2);
      setDiffResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to compare versions');
    } finally {
      setLoading(false);
    }
  };

  const renderTextDiff = (chunks) => (
    <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', overflow: 'auto', maxHeight: '500px' }}>
      {chunks.map((chunk, i) => (
        <div
          key={i}
          style={{
            background: chunk.added ? '#ECFDF5' : chunk.removed ? '#FEF2F2' : 'transparent',
            color: chunk.added ? '#065F46' : chunk.removed ? '#991B1B' : 'var(--text-main)',
            padding: '2px 1rem',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            borderLeft: chunk.added ? '3px solid #10B981' : chunk.removed ? '3px solid #EF4444' : '3px solid transparent'
          }}
        >
          {(chunk.added ? '+ ' : chunk.removed ? '- ' : '  ') + chunk.value}
        </div>
      ))}
    </div>
  );

  const renderCsvDiff = (result) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="hub-card" style={{ padding: '1.5rem' }}>
        <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.9rem' }}>Row Count</h4>
        <p style={{ margin: 0, fontSize: '0.9rem' }}>
          v{result.v1.version}: <strong>{result.v1.row_count.toLocaleString()}</strong> rows → 
          v{result.v2.version}: <strong>{result.v2.row_count.toLocaleString()}</strong> rows 
          <span style={{ color: result.row_diff.delta > 0 ? '#059669' : result.row_diff.delta < 0 ? '#DC2626' : 'var(--text-secondary)', marginLeft: '0.5rem' }}>
            ({result.row_diff.delta > 0 ? '+' : ''}{result.row_diff.delta} rows)
          </span>
        </p>
      </div>
      {result.column_diff.added.length > 0 && (
        <div>
          <p className="text-label" style={{ marginBottom: '0.5rem' }}>Columns Added</p>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {result.column_diff.added.map(c => <span key={c} className="badge" style={{ background: '#ECFDF5', color: '#065F46', border: '1px solid #A7F3D0' }}>{c}</span>)}
          </div>
        </div>
      )}
      {result.column_diff.removed.length > 0 && (
        <div>
          <p className="text-label" style={{ marginBottom: '0.5rem' }}>Columns Removed</p>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {result.column_diff.removed.map(c => <span key={c} className="badge" style={{ background: '#FEF2F2', color: '#991B1B', border: '1px solid #FECACA' }}>{c}</span>)}
          </div>
        </div>
      )}
      <div>
        <p className="text-label" style={{ marginBottom: '0.5rem' }}>Unchanged Columns ({result.column_diff.unchanged.length})</p>
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{result.column_diff.unchanged.join(', ')}</p>
      </div>
    </div>
  );

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <GitCompare size={20} className="text-secondary" /> Version Diff
        </h3>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
          <X size={20} color="var(--text-secondary)" />
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem', background: '#F9FAFB', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
        <div style={{ flex: 1 }}>
          <label className="text-label" style={{ marginBottom: '0.5rem', display: 'block' }}>Base Version (v1)</label>
          <select className="search-input" style={{ width: '100%', padding: '0.5rem' }} value={v1} onChange={e => setV1(e.target.value)}>
            <option value="" disabled>Select version</option>
            {versions.map(v => <option key={v.version_number} value={v.version_number}>Version {v.version_number} ({formatBytes(v.size_bytes)})</option>)}
          </select>
        </div>
        <ArrowRight size={24} color="var(--text-secondary)" style={{ marginTop: '1.5rem' }} />
        <div style={{ flex: 1 }}>
          <label className="text-label" style={{ marginBottom: '0.5rem', display: 'block' }}>Comparison Version (v2)</label>
          <select className="search-input" style={{ width: '100%', padding: '0.5rem' }} value={v2} onChange={e => setV2(e.target.value)}>
            <option value="" disabled>Select version</option>
            {versions.map(v => <option key={v.version_number} value={v.version_number}>Version {v.version_number} ({formatBytes(v.size_bytes)})</option>)}
          </select>
        </div>
        <button className="btn-primary" style={{ marginTop: '1.5rem' }} onClick={handleCompare} disabled={loading || !v1 || !v2 || v1 === v2}>
          {loading ? 'Comparing...' : 'Compare'}
        </button>
      </div>

      {error && (
        <div style={{ padding: '1rem', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 'var(--radius-md)', color: '#991B1B', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          {error}
        </div>
      )}

      {diffResult && (
        <div>
          {diffResult.type === 'text' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem', fontSize: '0.9rem' }}>
                <span style={{ color: '#059669', fontWeight: 600, background: '#ECFDF5', padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-sm)' }}>+{diffResult.stats.lines_added} lines added</span>
                <span style={{ color: '#DC2626', fontWeight: 600, background: '#FEF2F2', padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-sm)' }}>-{diffResult.stats.lines_removed} lines removed</span>
              </div>
              {renderTextDiff(diffResult.chunks)}
            </>
          )}

          {diffResult.type === 'csv' && renderCsvDiff(diffResult)}

          {diffResult.type === 'unsupported' && (
            <div style={{ padding: '2rem', textAlign: 'center', background: '#F9FAFB', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
              <p style={{ margin: '0 0 0.5rem 0', fontWeight: 600 }}>Preview not available</p>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{diffResult.message}</p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
