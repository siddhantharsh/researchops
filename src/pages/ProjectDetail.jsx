import React, { useState, useEffect } from 'react';
import { ArrowLeft, Lock, Plus, ShieldCheck, User as UserIcon, Pencil, Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getProject, updateProject } from '../api/projects';
import { getArtifacts } from '../api/artifacts';
import { getTransitions } from '../api/stages';
import ArtifactRow from '../components/ArtifactRow';
import UploadArtifactModal from '../components/UploadArtifactModal';
import UploadVersionModal from '../components/UploadVersionModal';
import TransitionRequestModal from '../components/TransitionRequestModal';
import StageTransitionBanner from '../components/StageTransitionBanner';
import AddMemberModal from '../components/AddMemberModal';
import ReviewPanel from '../components/ReviewPanel';
import { useAuth } from '../context/AuthContext';
import { getCompliance } from '../api/timeline';
import { getWorkspace } from '../api/workspace';
import WorkspaceEditor from '../components/WorkspaceEditor';
import WorkspaceComments from '../components/WorkspaceComments';

const ABSTRACT_TRUNCATE_LENGTH = 150;

const StageTracker = ({ stages, currentStageId }) => {
    const currentIndex = stages.findIndex(s => s.id === currentStageId);

    return (
        <div style={{ display: 'flex', alignItems: 'center', padding: '2rem 0', justifyContent: 'space-between', borderBottom: '1px solid #E5E7EB', marginBottom: '3rem', width: '100%', overflowX: 'auto' }}>
            {stages.map((stage, index) => (
                <React.Fragment key={stage.id}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 1, minWidth: '60px' }}>
                        <div style={{
                            width: '12px', height: '12px', borderRadius: '50%',
                            background: index <= currentIndex ? '#111827' : '#E5E7EB',
                            border: '2px solid white',
                            boxShadow: '0 0 0 2px ' + (index <= currentIndex ? '#111827' : 'transparent'),
                            transition: 'all 0.3s ease'
                        }} />
                        <span style={{
                            marginTop: '1rem', fontSize: '0.75rem', fontWeight: 600,
                            color: index <= currentIndex ? '#111827' : '#9CA3AF',
                            whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden'
                        }}>{stage.name}</span>
                    </div>
                    {index < stages.length - 1 && (
                        <div style={{ flex: 1, height: '2px', background: '#F3F4F6', margin: '0 0.5rem', marginBottom: '1.5rem', position: 'relative', minWidth: '40px' }}>
                            <div style={{ width: index < currentIndex ? '100%' : '0%', height: '100%', background: '#111827', transition: 'width 0.5s ease' }} />
                        </div>
                    )}
                </React.Fragment>
            ))}
        </div>
    );
};

const roleBadgeStyle = (role) => {
    const colors = {
        researcher: { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
        collaborator: { bg: '#F0FDF4', color: '#15803D', border: '#BBF7D0' },
        supervisor: { bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' }
    };
    const c = colors[role] || colors.researcher;
    return { background: c.bg, color: c.color, border: `1px solid ${c.border}`, padding: '2px 8px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 600, textTransform: 'capitalize' };
};

export const ProjectDetail = ({ projectId, onBack }) => {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('artifacts'); 
    
    const [projectData, setProjectData] = useState(null);
    const [artifacts, setArtifacts] = useState([]);
    const [transitions, setTransitions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState(null);
    const [integrityScore, setIntegrityScore] = useState(null);
    const [complianceBreakdown, setComplianceBreakdown] = useState(null);

    const [showUpload, setShowUpload] = useState(false);
    const [showMembers, setShowMembers] = useState(false);
    const [showTransition, setShowTransition] = useState(false);
    const [uploadVersionArtifact, setUploadVersionArtifact] = useState(null);
    const [reviewArtifact, setReviewArtifact] = useState(null);

    // Abstract state
    const [abstractExpanded, setAbstractExpanded] = useState(false);
    const [editingAbstract, setEditingAbstract] = useState(false);
    const [editAbstractText, setEditAbstractText] = useState('');

    // Workspace state
    const [workspaceData, setWorkspaceData] = useState({ content: '', template_style: 'ieee' });
    const [selectedWorkspaceText, setSelectedWorkspaceText] = useState('');

    const loadData = async () => {
        try {
            const [pRes, aRes, tRes, wRes] = await Promise.all([
                getProject(projectId),
                getArtifacts(projectId),
                getTransitions(projectId),
                getWorkspace(projectId).catch(() => ({ data: null }))
            ]);
            setProjectData(pRes.data);
            setArtifacts(aRes.data);
            setTransitions(tRes.data);
            if (wRes?.data) setWorkspaceData(wRes.data);
            setErrorMsg(null);

            // Compute compliance score
            try {
                const cRes = await getCompliance(projectId);
                setIntegrityScore(cRes.data.score);
                setComplianceBreakdown(cRes.data.breakdown);
            } catch(e) { setIntegrityScore(null); }
        } catch(e) {
            console.error(e);
            setErrorMsg(e.response?.data?.error || e.message);
        } finally { setLoading(false); }
    };

    useEffect(() => { if (projectId) loadData(); }, [projectId]);

    if(loading) return <div>Loading project...</div>;
    if(errorMsg) return <div>Error loading project: {errorMsg}</div>;
    if(!projectData) return <div>Project not found.</div>;

    const { project, stages, members, current_stage } = projectData;
    const pendingTransition = transitions.find(t => t.status === 'pending');
    const myRole = members.find(m => m.user.id === user.id)?.role;
    
    // Group artifacts by stage
    const groupedArtifacts = {};
    stages.forEach(s => groupedArtifacts[s.id] = []);
    artifacts.forEach(a => { if (groupedArtifacts[a.stage_id]) groupedArtifacts[a.stage_id].push(a); });

    // Abstract truncation
    const abstractText = project.abstract || '';
    const shouldTruncate = abstractText.length > ABSTRACT_TRUNCATE_LENGTH;
    const displayAbstract = shouldTruncate && !abstractExpanded ? abstractText.slice(0, ABSTRACT_TRUNCATE_LENGTH) + '...' : abstractText;

    const canEditProject = project.pi_id === user.id || myRole === 'supervisor';

    const handleSaveAbstract = async () => {
        try {
            await updateProject(projectId, { abstract: editAbstractText });
            setEditingAbstract(false);
            loadData();
        } catch(e) { alert('Failed to save abstract'); }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4rem' }}>
            {showUpload && <UploadArtifactModal projectId={projectId} stages={stages} onClose={() => setShowUpload(false)} onSuccess={() => {setShowUpload(false); loadData();}} />}
            {showMembers && <AddMemberModal projectId={projectId} existingMembers={members} piId={project.pi_id} onClose={() => setShowMembers(false)} onSuccess={() => {setShowMembers(false); loadData();}} />}
            {showTransition && <TransitionRequestModal projectId={projectId} currentStageId={project.current_stage_id} stages={stages} onClose={() => setShowTransition(false)} onSuccess={() => {setShowTransition(false); loadData();}} />}
            {uploadVersionArtifact && <UploadVersionModal artifact={uploadVersionArtifact} currentVersion={uploadVersionArtifact.current_version} onClose={() => setUploadVersionArtifact(null)} onSuccess={() => {setUploadVersionArtifact(null); loadData();}} />}
            {reviewArtifact && <ReviewPanel artifact={reviewArtifact} projectRole={myRole} onClose={() => setReviewArtifact(null)} />}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button onClick={onBack} className="btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', border: 'none', background: 'transparent', paddingLeft: 0 }}>
                    <ArrowLeft size={16} /> Back to Projects
                </button>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    {myRole && <span style={roleBadgeStyle(myRole)}>{myRole}</span>}
                    {(myRole === 'researcher' || myRole === 'collaborator') && (
                        <button className="btn-primary" onClick={() => setShowTransition(true)}>Request Transition</button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-12 gap-12">
                <div className="col-span-8">
                    {pendingTransition && <StageTransitionBanner transition={pendingTransition} userRole={myRole} stages={stages} onResolved={loadData} />}

                    <section style={{ marginBottom: '2rem' }}>
                        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'center' }}>
                            <span className="badge badge-gray">{project.is_archived ? 'Archived' : 'Active Mission'}</span>
                            <span className="text-label" style={{textTransform:'capitalize'}}>{project.research_type}</span>
                        </div>
                        <h1 style={{ marginBottom: '1rem', fontSize: '2.5rem', lineHeight: '1.1' }}>{project.title}</h1>
                        
                        {/* Abstract with truncation and inline editing */}
                        {editingAbstract ? (
                            <div style={{ maxWidth: '700px' }}>
                                <textarea 
                                    className="search-input" 
                                    style={{ width: '100%', minHeight: '120px', fontFamily: 'inherit', fontSize: '1.125rem', lineHeight: '1.6', color: '#4B5563' }} 
                                    value={editAbstractText} 
                                    onChange={e => setEditAbstractText(e.target.value)} 
                                    autoFocus 
                                />
                                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                                    <button className="btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={handleSaveAbstract}>
                                        <Check size={14} /> Save
                                    </button>
                                    <button className="btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => setEditingAbstract(false)}>
                                        <X size={14} /> Cancel
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div style={{ maxWidth: '700px', position: 'relative' }}>
                                <p style={{ color: '#4B5563', fontSize: '1.125rem', lineHeight: '1.6', display: 'inline' }}>
                                    {displayAbstract}
                                    {shouldTruncate && (
                                        <button 
                                            onClick={() => setAbstractExpanded(!abstractExpanded)} 
                                            style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '1rem', marginLeft: '4px', padding: 0 }}
                                        >
                                            {abstractExpanded ? 'Show less' : 'Read more'}
                                        </button>
                                    )}
                                </p>
                                {canEditProject && (
                                    <button 
                                        onClick={() => { setEditAbstractText(abstractText); setEditingAbstract(true); }} 
                                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)', marginLeft: '8px', padding: '2px', verticalAlign: 'middle' }}
                                        title="Edit abstract"
                                    >
                                        <Pencil size={14} />
                                    </button>
                                )}
                            </div>
                        )}
                    </section>

                    <StageTracker stages={stages} currentStageId={project.current_stage_id} />

                    <div>
                        <div style={{ display: 'flex', gap: '2rem', borderBottom: '1px solid #E5E7EB', marginBottom: '2rem' }}>
                            {['workspace', 'artifacts'].map(tab => (
                                <button key={tab} onClick={() => setActiveTab(tab)} className="text-label" style={{
                                        padding: '0 0 1rem 0', border: 'none', background: 'transparent', cursor: 'pointer',
                                        color: activeTab === tab ? '#111827' : '#9CA3AF',
                                        borderBottom: activeTab === tab ? '2px solid #111827' : '2px solid transparent',
                                        textTransform: 'capitalize', fontSize: '0.9rem', letterSpacing: '0'
                                    }}>
                                    {tab}
                                </button>
                            ))}
                        </div>

                        <AnimatePresence mode="wait">
                            <motion.div key={activeTab} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}>
                                {activeTab === 'workspace' && (
                                   <div className="grid grid-cols-12 gap-8">
                                      <div className="col-span-8">
                                          <div style={{ background: 'white', borderRadius: '12px', border: '1px solid #E5E7EB', padding: '1rem' }}>
                                              {workspaceData !== null ? (
                                                  <WorkspaceEditor 
                                                      projectId={projectId} 
                                                      role={myRole} 
                                                      initialContent={workspaceData.content} 
                                                      initialTemplate={workspaceData.template_style}
                                                      onTextSelect={setSelectedWorkspaceText}
                                                  />
                                              ) : (
                                                  <p style={{ color: 'var(--text-tertiary)', padding: '2rem' }}>Loading Workspace...</p>
                                              )}
                                          </div>
                                      </div>
                                      <div className="col-span-4">
                                          <WorkspaceComments 
                                              projectId={projectId} 
                                              selectedText={selectedWorkspaceText}
                                              onCommentAdded={() => { setSelectedWorkspaceText(''); }}
                                          />
                                      </div>
                                   </div>
                                )}

                                {activeTab === 'artifacts' && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <h3>Artifacts by Stage</h3>
                                            {!project.is_archived && <button className="btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }} onClick={() => setShowUpload(true)}><Plus size={14} /> Upload Artifact</button>}
                                        </div>
                                        
                                        {stages.map(stage => {
                                            const stageArts = groupedArtifacts[stage.id];
                                            if(!stageArts || stageArts.length === 0) return null;
                                            return (
                                                <div key={stage.id}>
                                                   <h4 style={{fontSize: '1rem', marginBottom: '1rem', color: 'var(--text-main)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem'}}>
                                                      {stage.name} {stage.is_locked ? <Lock size={12} style={{display:'inline', marginLeft:'4px'}} /> : null}
                                                   </h4>
                                                   <div>
                                                      {stageArts.map(art => (
                                                         <ArtifactRow key={art.id} artifact={art} onUploadVersion={setUploadVersionArtifact} onReview={setReviewArtifact} />
                                                      ))}
                                                   </div>
                                                </div>
                                            );
                                        })}
                                        {artifacts.length === 0 && <p className="text-secondary">No artifacts uploaded yet.</p>}
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>

                <div className="col-span-4" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', marginTop: '2rem' }}>
                    <div className="hub-card" style={{ background: '#111827', color: 'white', border: 'none' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                            <div>
                                <h3 style={{ color: 'white', margin: 0 }}>Compliance Level</h3>
                                <p style={{ fontSize: '0.8rem', opacity: 0.7 }}>Multi-factor integrity score.</p>
                            </div>
                            <ShieldCheck size={20} color="white" />
                        </div>
                        <div style={{ fontSize: '3rem', fontWeight: 600, lineHeight: 1, marginBottom: '1rem', color: integrityScore >= 80 ? '#34D399' : integrityScore >= 50 ? '#FBBF24' : '#F87171' }}>
                            {integrityScore !== null ? `${integrityScore}%` : '...'}
                        </div>
                        <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.2)', borderRadius: '2px', marginBottom: '1.5rem' }}>
                            <div style={{ width: `${integrityScore || 0}%`, height: '100%', background: integrityScore >= 80 ? '#34D399' : integrityScore >= 50 ? '#FBBF24' : '#F87171', borderRadius: '2px', transition: 'width 0.5s ease' }} />
                        </div>
                        {complianceBreakdown && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.75rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ opacity: 0.8 }}>Chain Integrity</span>
                                    <span style={{ fontWeight: 600, color: complianceBreakdown.chain_integrity.valid ? '#34D399' : '#F87171' }}>{complianceBreakdown.chain_integrity.score}/{complianceBreakdown.chain_integrity.max}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ opacity: 0.8 }}>Artifact Coverage</span>
                                    <span style={{ fontWeight: 600, color: complianceBreakdown.artifact_coverage.score === complianceBreakdown.artifact_coverage.max ? '#34D399' : '#FBBF24' }}>{complianceBreakdown.artifact_coverage.score}/{complianceBreakdown.artifact_coverage.max}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ opacity: 0.8 }}>Supervisor Assigned</span>
                                    <span style={{ fontWeight: 600, color: complianceBreakdown.supervisor_assigned.has_supervisor ? '#34D399' : '#F87171' }}>{complianceBreakdown.supervisor_assigned.score}/{complianceBreakdown.supervisor_assigned.max}</span>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="hub-card">
                        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1.5rem'}}>
                            <h3 style={{ fontSize: '1rem', margin:0 }}>Project Team</h3>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {members.map(m => (
                                <div key={m.user.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#F3F4F6', display:'flex', alignItems:'center', justifyContent:'center' }}>
                                       <UserIcon size={16} color="var(--text-secondary)" />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <p style={{ fontSize: '0.85rem', fontWeight: 600, margin:0 }}>{m.user.full_name}</p>
                                        <p style={{ fontSize: '0.75rem', color: '#6B7280', margin:0, textTransform:'capitalize' }}>{m.role}</p>
                                    </div>
                                </div>
                            ))}
                            {(myRole === 'supervisor' || project.pi_id === user.id) && (
                               <button className="btn-secondary" style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }} onClick={() => setShowMembers(true)}>Manage Access</button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
