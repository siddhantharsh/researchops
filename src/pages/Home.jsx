import React, { useState, useEffect } from 'react';
import { ArrowUpRight, Clock, ShieldCheck, Plus, Activity, ArrowRight, TrendingUp, Folder } from 'lucide-react';
import { motion } from 'framer-motion';
import { getProjects } from '../api/projects';
import { getTimeline, getCompliance } from '../api/timeline';
import NewProjectModal from '../components/NewProjectModal';
import { timeAgo, formatEventType } from '../utils/format';

const roleBadgeStyle = (role) => {
    const colors = {
        researcher: { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
        collaborator: { bg: '#F0FDF4', color: '#15803D', border: '#BBF7D0' },
        supervisor: { bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' }
    };
    const c = colors[role] || colors.researcher;
    return { background: c.bg, color: c.color, border: `1px solid ${c.border}`, padding: '2px 8px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 600, textTransform: 'capitalize' };
};

const StatCard = ({ icon: Icon, label, value, trend, trendValue }) => (
    <div className="hub-card" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', padding: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ padding: '0.6rem', background: '#F9FAFB', borderRadius: '8px', border: '1px solid #F3F4F6' }}>
                <Icon size={20} color="#111827" strokeWidth={2} />
            </div>
            {trend && (
                <div style={{
                    display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', fontWeight: 600,
                    color: trend === 'up' ? '#059669' : '#DC2626', padding: '4px 8px', borderRadius: '20px', background: trend === 'up' ? '#ECFDF5' : '#FEF2F2'
                }}>
                    {trend === 'up' ? <TrendingUp size={12} /> : null}
                    {trendValue}
                </div>
            )}
        </div>
        <div style={{ marginTop: '2rem' }}>
            <h3 className="text-display" style={{ fontSize: '2.5rem', marginBottom: '0.25rem' }}>{value}</h3>
            <p className="text-label">{label}</p>
        </div>
    </div>
);

const ProjectRow = ({ project, onClick }) => (
    <div onClick={() => onClick(project.id)} className="hub-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 2rem', marginBottom: '1rem', cursor: 'pointer', borderRadius: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flex: 1 }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: project.is_archived ? '#9CA3AF' : '#10B981' }} />
            <div>
                <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '2px' }}>{project.title}</h4>
                <p style={{ color: '#6B7280', fontSize: '0.85rem' }}>{project.research_type} • {project.current_stage_name || 'Proposal'}</p>
            </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
            {project.my_role && <span style={roleBadgeStyle(project.my_role)}>{project.my_role}</span>}
            <div style={{ textAlign: 'right' }}>
                <p className="text-label" style={{ marginBottom: '4px' }}>Last Updated</p>
                <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{timeAgo(project.updated_at)}</p>
            </div>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ArrowRight size={14} />
            </div>
        </div>
    </div>
);

export const Home = ({ onSelectProject }) => {
    const [projects, setProjects] = useState([]);
    const [feed, setFeed] = useState([]);
    const [showNewModal, setShowNewModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [integrityScore, setIntegrityScore] = useState(null);

    const loadData = async () => {
       try {
           const projRes = await getProjects();
           setProjects(projRes.data);
           
           let events = [];
           for (const p of projRes.data) {
              const evRes = await getTimeline(p.id, {limit: 3});
              events = [...events, ...evRes.data.events];
           }
           events.sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
           setFeed(events.slice(0, 5));

           // Compute average compliance score
           if (projRes.data.length > 0) {
              let totalScore = 0;
              for (const p of projRes.data) {
                try {
                  const cRes = await getCompliance(p.id);
                  totalScore += cRes.data.score;
                } catch(e) { /* skip */ }
              }
              setIntegrityScore(Math.round(totalScore / projRes.data.length));
           } else {
              setIntegrityScore(100);
           }
       } catch(e) {} finally { setLoading(false); }
    };

    useEffect(() => { loadData(); }, []);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5rem', paddingBottom: '4rem' }}>
            {showNewModal && <NewProjectModal onClose={() => setShowNewModal(false)} onSuccess={() => { setShowNewModal(false); loadData(); }} />}
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '1rem' }}>
                <div>
                    <h1 style={{ marginBottom: '0.5rem', fontSize: '2.5rem' }}>Overview</h1>
                    <p style={{ color: '#6B7280', fontSize: '1.125rem' }}>Research lifecycle status and pending items.</p>
                </div>
                <button className="btn-primary" style={{ padding: '0.875rem 1.5rem', borderRadius: '50px' }} onClick={() => setShowNewModal(true)}>
                    <Plus size={18} /> New Project
                </button>
            </div>

            <div className="grid grid-cols-4 gap-8">
                <StatCard label="Active Projects" value={projects.length} icon={ArrowUpRight} />
                <StatCard label="Integrity Score" value={integrityScore !== null ? `${integrityScore}%` : '...'} icon={ShieldCheck} trend={integrityScore === 100 ? 'up' : undefined} trendValue={integrityScore === 100 ? 'All Clean' : undefined} />
                <StatCard label="Pending Reviews" value="0" icon={Clock} />
                <StatCard label="Total Events" value={feed.length ? '10+' : '0'} icon={Activity} />
            </div>

            <div className="grid grid-cols-12 gap-12">
                <div className="col-span-8">
                    <div className="flex justify-between items-center" style={{ marginBottom: '2rem' }}>
                        <h2>Recent Activity</h2>
                    </div>
                    <div>
                        {loading ? <p>Loading projects...</p> : projects.length === 0 ? <p>No projects found. Create one above.</p> : projects.slice(0, 5).map(project => (
                            <ProjectRow key={project.id} project={project} onClick={onSelectProject} />
                        ))}
                    </div>
                </div>

                <div className="col-span-4">
                    <h2 style={{ marginBottom: '2rem' }}>System Feed</h2>
                    <div className="hub-card" style={{ padding: '0', overflow: 'hidden', border: 'none', background: 'transparent' }}>
                        <div style={{ padding: '0', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                            {feed.length === 0 ? <p>No events recorded.</p> : feed.map((item, i) => (
                                <div key={i} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                                    <div style={{ marginTop: '6px', width: '8px', height: '8px', borderRadius: '50%', background: '#E5E7EB' }} />
                                    <div>
                                        <p style={{ fontSize: '0.9rem', lineHeight: '1.5' }}>
                                            <span style={{ fontWeight: 600 }}>{item.actor_name}</span> {formatEventType(item.event_type)}
                                        </p>
                                        <p className="text-label" style={{ marginTop: '4px', fontSize: '0.7rem' }}>{timeAgo(item.timestamp)}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
