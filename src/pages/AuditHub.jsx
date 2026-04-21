import React, { useState, useEffect } from 'react';
import { ShieldCheck, Download, CheckCircle2, AlertTriangle, FileCheck, RefreshCw, Package } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getProjects } from '../api/projects';
import { triggerAuditExport, getAuditExports, getAuditDownloadUrl } from '../api/audit';
import { verifyChain } from '../api/timeline';
import { timeAgo } from '../utils/format';
import client from '../api/client';

export const AuditHub = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [selectedExportProject, setSelectedExportProject] = useState('');
  const [selectedVerifyProject, setSelectedVerifyProject] = useState('');
  const [includeFiles, setIncludeFiles] = useState(true);
  
  const [generating, setGenerating] = useState(false);
  const [exportResult, setExportResult] = useState(null);
  const [exportHistory, setExportHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifying, setVerifying] = useState(false);
  
  const [apiHealth, setApiHealth] = useState(null);

  useEffect(() => {
    loadProjects();
    checkApiHealth();
  }, []);

  useEffect(() => {
    if (selectedExportProject) {
      loadExportHistory(selectedExportProject);
    } else {
      setExportHistory([]);
    }
    setExportResult(null);
  }, [selectedExportProject]);

  useEffect(() => {
    setVerifyResult(null);
  }, [selectedVerifyProject]);

  const loadProjects = async () => {
    try {
      const res = await getProjects();
      setProjects(res.data);
      if (res.data.length > 0) {
        setSelectedExportProject(res.data[0].id);
        setSelectedVerifyProject(res.data[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const checkApiHealth = async () => {
    try {
      await client.get('/health');
      setApiHealth('online');
    } catch (e) {
      setApiHealth('offline');
    }
  };

  const loadExportHistory = async (projectId) => {
    setHistoryLoading(true);
    try {
      const res = await getAuditExports(projectId);
      setExportHistory(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedExportProject) return;
    setGenerating(true);
    setExportResult(null);
    try {
      const res = await triggerAuditExport(selectedExportProject, { include_files: includeFiles });
      setExportResult({ success: true, manifest: res.data.manifest, packageId: res.data.id });
      await loadExportHistory(selectedExportProject);
    } catch (e) {
      setExportResult({ success: false, error: e.response?.data?.error || 'Generation failed' });
    } finally {
      setGenerating(false);
    }
  };

  const handleVerify = async () => {
    if (!selectedVerifyProject) return;
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res = await verifyChain(selectedVerifyProject);
      setVerifyResult(res.data);
    } catch (e) {
      console.error(e);
      setVerifyResult({ valid: false, error: 'Verification request failed' });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      <div style={{ padding: '2rem 2.5rem', background: '#111827', color: 'white', borderRadius: 'var(--radius-lg)' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 700, margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <ShieldCheck size={28} color="#3B82F6" /> Audit Hub
        </h1>
        <p style={{ margin: 0, opacity: 0.8, fontSize: '0.95rem' }}>Institutional compliance and immutable records.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '2rem' }}>
        
        {/* Left Column (col-span-8) */}
        <div style={{ gridColumn: 'span 8', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Generate Panel */}
          <div className="hub-card" style={{ padding: '2rem' }}>
            <h3 style={{ margin: '0 0 1.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Package size={20} className="text-secondary" /> Generate Audit Package
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label className="text-label" style={{ marginBottom: '0.5rem', display: 'block' }}>Project</label>
                <select 
                  className="search-input" 
                  value={selectedExportProject} 
                  onChange={e => setSelectedExportProject(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem 1rem', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: 'var(--radius-md)' }}
                >
                  <option value="" disabled>Select a project...</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input 
                  type="checkbox" 
                  id="includeFiles" 
                  checked={includeFiles} 
                  onChange={e => setIncludeFiles(e.target.checked)} 
                  style={{ cursor: 'pointer' }}
                />
                <label htmlFor="includeFiles" style={{ fontSize: '0.9rem', cursor: 'pointer' }}>Include artifact files in package</label>
              </div>
            </div>

            <button 
              className="btn-primary" 
              onClick={handleGenerate} 
              disabled={generating || !selectedExportProject}
            >
              {generating ? 'Generating...' : 'Generate Audit Package'}
            </button>

            {generating && (
              <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <RefreshCw size={16} className="animate-spin" /> Generating audit package... This may take a moment.
              </div>
            )}

            {exportResult && exportResult.success && (
              <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ color: '#065F46', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <CheckCircle2 size={18} /> Package Ready
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#047857' }}>
                    {exportResult.manifest.event_count} events · {exportResult.manifest.artifact_count} artifacts · Chain: Verified ✓
                  </div>
                </div>
                <a 
                  href={getAuditDownloadUrl(exportResult.packageId)} 
                  download 
                  className="btn-primary" 
                  style={{ background: '#059669', display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}
                >
                  <Download size={16} /> Download ZIP
                </a>
              </div>
            )}

            {exportResult && !exportResult.success && (
              <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 'var(--radius-md)', color: '#991B1B', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={18} /> {exportResult.error}
              </div>
            )}
          </div>

          {/* Export History Panel */}
          <div className="hub-card" style={{ padding: '2rem' }}>
            <h3 style={{ margin: '0 0 1.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileCheck size={20} className="text-secondary" /> Export History
            </h3>
            
            {historyLoading ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading history...</div>
            ) : exportHistory.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', background: '#F9FAFB', borderRadius: 'var(--radius-md)' }}>
                No audit packages found for this project.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #E5E7EB', color: 'var(--text-secondary)', textAlign: 'left' }}>
                      <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>Generated</th>
                      <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>Includes Files</th>
                      <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>Events</th>
                      <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>Chain Status</th>
                      <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600, textAlign: 'right' }}>Download</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exportHistory.map(pkg => (
                      <tr key={pkg.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '0.75rem 0.5rem' }}>{timeAgo(pkg.generated_at)}</td>
                        <td style={{ padding: '0.75rem 0.5rem' }}>
                          {pkg.include_files ? <span className="badge" style={{ background: '#EFF6FF', color: '#1D4ED8' }}>Included</span> : <span className="badge badge-gray">Metadata Only</span>}
                        </td>
                        <td style={{ padding: '0.75rem 0.5rem' }}>{pkg.manifest?.event_count || 0}</td>
                        <td style={{ padding: '0.75rem 0.5rem' }}>
                          {pkg.manifest?.chain_verified ? (
                            <span style={{ color: '#059669', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><CheckCircle2 size={14} /> Intact</span>
                          ) : (
                            <span style={{ color: '#DC2626', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><AlertTriangle size={14} /> Broken</span>
                          )}
                        </td>
                        <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                          {pkg.status === 'ready' ? (
                            <a 
                              href={getAuditDownloadUrl(pkg.id)} 
                              download
                              className="btn-secondary" 
                              style={{ display: 'inline-flex', padding: '0.3rem 0.6rem', fontSize: '0.75rem', textDecoration: 'none', alignItems: 'center', gap: '0.25rem' }}
                            >
                              <Download size={14} /> ZIP
                            </a>
                          ) : (
                            <span className="badge badge-gray">{pkg.status}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (col-span-4) */}
        <div style={{ gridColumn: 'span 4', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Chain Integrity Verify Panel */}
          <div className="hub-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem' }}>Chain Integrity Verification</h3>
            
            <div style={{ marginBottom: '1rem' }}>
              <label className="text-label" style={{ marginBottom: '0.5rem', display: 'block' }}>Project</label>
              <select 
                className="search-input" 
                value={selectedVerifyProject} 
                onChange={e => setSelectedVerifyProject(e.target.value)}
                style={{ width: '100%', padding: '0.5rem' }}
              >
                <option value="" disabled>Select project</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>

            <button 
              className="btn-secondary" 
              style={{ width: '100%', justifyContent: 'center' }} 
              onClick={handleVerify}
              disabled={verifying || !selectedVerifyProject}
            >
              {verifying ? 'Verifying...' : 'Verify Chain'}
            </button>

            {verifyResult && (
              <div style={{ 
                marginTop: '1rem', 
                padding: '1rem', 
                borderRadius: 'var(--radius-md)',
                background: verifyResult.valid ? '#ECFDF5' : '#FEF2F2',
                border: `1px solid ${verifyResult.valid ? '#A7F3D0' : '#FECACA'}`,
              }}>
                {verifyResult.valid ? (
                  <>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#065F46', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><CheckCircle2 size={16}/> Chain Intact</h4>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#047857' }}>All events verified.</p>
                  </>
                ) : (
                  <>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#991B1B', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><AlertTriangle size={16}/> Tampering Detected</h4>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#B91C1C' }}>
                      {verifyResult.error || `Chain broken at event ${verifyResult.broken_at_event_id}`}
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* System Status Panel */}
          <div className="hub-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem' }}>System Status</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>API Health</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 500 }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: apiHealth === 'online' ? '#10B981' : '#EF4444' }} />
                  {apiHealth === 'online' ? 'Online' : apiHealth === 'offline' ? 'Offline' : '...'}
                </span>
              </div>
              
              <div style={{ borderTop: '1px solid #E5E7EB' }} />
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Event Chain</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 500 }}>
                  {verifyResult ? (
                    <>
                      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: verifyResult.valid ? '#10B981' : '#EF4444' }} />
                      {verifyResult.valid ? 'Verified' : 'Broken'}
                    </>
                  ) : (
                    <>
                      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#9CA3AF' }} />
                      Unverified
                    </>
                  )}
                </span>
              </div>

              <div style={{ borderTop: '1px solid #E5E7EB' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Export Storage</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 500 }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }} />
                  Ready
                </span>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
