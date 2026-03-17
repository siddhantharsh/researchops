import React from 'react';
import {
    Search,
    ChevronRight,
    Folder,
    Filter,
    MoreHorizontal,
    Plus
} from 'lucide-react';
import { motion } from 'framer-motion';

export const Projects = ({ onSelectProject }) => {
    const projects = [
        { id: 1, title: "Neural Plasticity in Post-Quantum Computing", PI: "Dr. Sarah Chen", stage: "Data Collection", date: "Jan 12, 2026", compliance: "98%", status: 'Active' },
        { id: 2, title: "Socio-Economic Impacts of Autonomous Transit", PI: "Prof. James Miller", stage: "Analysis", date: "Feb 02, 2026", compliance: "94%", status: 'On Hold' },
        { id: 3, title: "Sustainable Mycelium-Based Packaging", PI: "Dr. Sarah Chen", stage: "Final Review", date: "Oct 15, 2025", compliance: "100%", status: 'Active' },
        { id: 4, title: "CRISPR-Modified Marine Bio-Luminescence", PI: "Dr. Elena Rodriguez", stage: "Proposal", date: "Feb 06, 2026", compliance: "--%", status: 'Draft' },
    ];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4rem', paddingBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '1rem' }}>
                <div>
                    <h1 style={{ marginBottom: '0.5rem' }}>Projects</h1>
                    <p style={{ color: '#6B7280', fontSize: '1.125rem' }}>Active research portfolio.</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button className="btn-secondary">
                        <Filter size={16} /> Filter
                    </button>
                    <button className="btn-primary">
                        <Plus size={16} /> New Project
                    </button>
                </div>
            </div>

            <div className="hub-card" style={{ padding: 0, overflow: 'hidden', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.02)' }}>
                <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #F3F4F6', background: '#F9FAFB' }}>
                    <div className="search-input-container" style={{ width: '100%' }}>
                        <Search className="search-icon" size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                        <input
                            type="text"
                            placeholder="Search projects..."
                            className="search-input"
                            style={{ paddingLeft: '2.5rem', background: 'transparent', border: 'none', boxShadow: 'none' }}
                        />
                    </div>
                </div>

                <table>
                    <thead>
                        <tr style={{ background: '#F9FAFB' }}>
                            <th style={{ paddingLeft: '2rem' }}>Project Name</th>
                            <th style={{ width: '15%' }}>Stage</th>
                            <th style={{ width: '15%' }}>Integrity</th>
                            <th style={{ width: '10%' }}>Status</th>
                            <th style={{ width: '5%' }}></th>
                        </tr>
                    </thead>
                    <tbody>
                        {projects.map((project) => (
                            <motion.tr
                                key={project.id}
                                whileHover={{ backgroundColor: '#F9FAFB' }}
                                style={{ cursor: 'pointer', transition: 'background 0.2s ease' }}
                                onClick={() => onSelectProject(project.id)}
                            >
                                <td style={{ paddingLeft: '2rem' }}>
                                    <div className="flex items-center gap-4">
                                        <div style={{ width: '2.5rem', height: '2.5rem', background: '#F3F4F6', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#111827' }}>
                                            <Folder size={18} strokeWidth={2} />
                                        </div>
                                        <div>
                                            <p style={{ fontWeight: 600, fontSize: '0.95rem', color: '#111827' }}>{project.title}</p>
                                            <p style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '2px' }}>{project.PI} • Last updated {project.date}</p>
                                        </div>
                                    </div>
                                </td>
                                <td>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#374151' }}>{project.stage}</span>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <div style={{ flex: 1, height: '4px', background: '#E5E7EB', borderRadius: '2px', maxWidth: '60px' }}>
                                            <div style={{ width: project.compliance, height: '100%', background: '#111827', borderRadius: '2px' }} />
                                        </div>
                                        <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{project.compliance}</span>
                                    </div>
                                </td>
                                <td>
                                    <span className={`badge ${project.status === 'Active' ? 'badge-dark' : 'badge-gray'}`}>{project.status}</span>
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                    <MoreHorizontal size={18} color="#9CA3AF" />
                                </td>
                            </motion.tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
