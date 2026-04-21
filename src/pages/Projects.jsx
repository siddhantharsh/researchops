import React, { useState, useEffect } from 'react';
import { Search, Folder, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import { getProjects } from '../api/projects';
import NewProjectModal from '../components/NewProjectModal';
import { timeAgo } from '../utils/format';

const roleBadgeStyle = (role) => {
    const colors = {
        researcher: { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
        collaborator: { bg: '#F0FDF4', color: '#15803D', border: '#BBF7D0' },
        supervisor: { bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' }
    };
    const c = colors[role] || colors.researcher;
    return { background: c.bg, color: c.color, border: `1px solid ${c.border}`, padding: '2px 8px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 600, textTransform: 'capitalize' };
};

export const Projects = ({ onSelectProject }) => {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showNewModal, setShowNewModal] = useState(false);
    const [search, setSearch] = useState('');

    const loadProjects = async () => {
        try {
            const res = await getProjects();
            setProjects(res.data);
        } catch(e) {} finally { setLoading(false); }
    };

    useEffect(() => { loadProjects(); }, []);

    const filtered = projects.filter(p => p.title.toLowerCase().includes(search.toLowerCase()));

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4rem', paddingBottom: '2rem' }}>
            {showNewModal && <NewProjectModal onClose={() => setShowNewModal(false)} onSuccess={() => { setShowNewModal(false); loadProjects(); }} />}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '1rem' }}>
                <div>
                    <h1 style={{ marginBottom: '0.5rem' }}>Projects</h1>
                    <p style={{ color: '#6B7280', fontSize: '1.125rem' }}>Active research portfolio.</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button className="btn-primary" onClick={() => setShowNewModal(true)}>
                        <Plus size={16} /> New Project
                    </button>
                </div>
            </div>

            <div className="hub-card" style={{ padding: 0, overflow: 'hidden', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.02)' }}>
                <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #F3F4F6', background: '#F9FAFB' }}>
                    <div className="search-input-container" style={{ width: '100%' }}>
                        <Search className="search-icon" size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                        <input type="text" placeholder="Search projects..." value={search} onChange={e => setSearch(e.target.value)} className="search-input" style={{ paddingLeft: '2.5rem', background: 'transparent', border: 'none', boxShadow: 'none' }} />
                    </div>
                </div>

                <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ background: '#F9FAFB', borderBottom: '1px solid var(--border-light)', color: 'var(--text-tertiary)' }}>
                            <th style={{ padding: '1rem 2rem', fontWeight: 500 }}>Project Name</th>
                            <th style={{ width: '15%', padding: '1rem', fontWeight: 500 }}>Type</th>
                            <th style={{ width: '15%', padding: '1rem', fontWeight: 500 }}>Stage</th>
                            <th style={{ width: '12%', padding: '1rem', fontWeight: 500 }}>My Role</th>
                            <th style={{ width: '10%', padding: '1rem', fontWeight: 500 }}>Compliance</th>
                            <th style={{ width: '10%', padding: '1rem', fontWeight: 500 }}>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? <tr><td colSpan="5" style={{ padding: '2rem', textAlign: 'center' }}>Loading...</td></tr> : filtered.length === 0 ? <tr><td colSpan="5" style={{ padding: '2rem', textAlign: 'center' }}>No projects found.</td></tr> : filtered.map((project) => (
                            <motion.tr key={project.id} whileHover={{ backgroundColor: '#F9FAFB' }} style={{ cursor: 'pointer', transition: 'background 0.2s ease', borderBottom: '1px solid var(--border-light)' }} onClick={() => onSelectProject(project.id)}>
                                <td style={{ padding: '1rem 2rem' }}>
                                    <div className="flex items-center gap-4">
                                        <div style={{ width: '2.5rem', height: '2.5rem', background: '#F3F4F6', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#111827' }}>
                                            <Folder size={18} strokeWidth={2} />
                                        </div>
                                        <div>
                                            <p style={{ fontWeight: 600, fontSize: '0.95rem', color: '#111827' }}>{project.title}</p>
                                            <p style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '2px' }}>Last updated {timeAgo(project.updated_at)}</p>
                                        </div>
                                    </div>
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <span style={{ fontSize: '0.85rem', color: '#374151', textTransform: 'capitalize' }}>{project.research_type}</span>
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#374151' }}>{project.current_stage_name || 'Proposal'}</span>
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <span style={roleBadgeStyle(project.my_role)}>{project.my_role}</span>
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <span style={{ 
                                      color: project.compliance === 100 ? '#059669' : project.compliance > 80 ? '#D97706' : '#DC2626', 
                                      fontWeight: 600, fontSize: '0.85rem' 
                                    }}>
                                      {project.compliance}%
                                    </span>
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <span className={`badge ${project.is_archived ? 'badge-gray' : 'badge-dark'}`}>{project.is_archived ? 'Archived' : 'Active'}</span>
                                </td>
                            </motion.tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
