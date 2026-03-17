import React from 'react';
import {
    ArrowUpRight,
    Clock,
    FileText,
    ShieldCheck,
    Plus,
    Activity,
    ArrowRight,
    TrendingUp
} from 'lucide-react';
import { motion } from 'framer-motion';

const StatCard = ({ icon: Icon, label, value, trend, trendValue }) => (
    <div
        className="hub-card"
        style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', padding: '1.75rem' }}
    >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ padding: '0.6rem', background: '#F9FAFB', borderRadius: '8px', border: '1px solid #F3F4F6' }}>
                <Icon size={20} color="#111827" strokeWidth={2} />
            </div>
            {trend && (
                <div style={{
                    display: 'flex', alignItems: 'center', gap: '4px',
                    fontSize: '0.75rem', fontWeight: 600,
                    color: trend === 'up' ? '#059669' : '#DC2626',
                    padding: '4px 8px', borderRadius: '20px',
                    background: trend === 'up' ? '#ECFDF5' : '#FEF2F2'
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
    <div
        onClick={() => onClick(project.id)}
        className="hub-card"
        style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '1.25rem 2rem', marginBottom: '1rem', cursor: 'pointer',
            borderRadius: '16px'
        }}
    >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flex: 1 }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: project.status === 'Running' ? '#10B981' : '#F59E0B' }} />
            <div>
                <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '2px' }}>{project.title}</h4>
                <p style={{ color: '#6B7280', fontSize: '0.85rem' }}>{project.stage}</p>
            </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '3rem' }}>
            <div style={{ textAlign: 'right' }}>
                <p className="text-label" style={{ marginBottom: '4px' }}>Artifacts</p>
                <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{project.artifactsCount}</p>
            </div>
            <div style={{ textAlign: 'right' }}>
                <p className="text-label" style={{ marginBottom: '4px' }}>Deadline</p>
                <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>2 Days</p>
            </div>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ArrowRight size={14} />
            </div>
        </div>
    </div>
);

export const Home = ({ onSelectProject }) => {
    const projects = [
        { id: 1, title: "Neural Plasticity in Post-Quantum Computing", status: "Running", artifactsCount: 24, stage: "Data Collection" },
        { id: 2, title: "Socio-Economic Impacts of Autonomous Transit", status: "Paused", artifactsCount: 12, stage: "Analysis" },
        { id: 3, title: "Sustainable Mycelium-Based Packaging", status: "Running", artifactsCount: 45, stage: "Review" }
    ];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5rem', paddingBottom: '4rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '1rem' }}>
                <div>
                    <h1 style={{ marginBottom: '0.5rem', fontSize: '2.5rem' }}>Overview</h1>
                    <p style={{ color: '#6B7280', fontSize: '1.125rem' }}>Research lifecycle status and pending items.</p>
                </div>
                <button className="btn-primary" style={{ padding: '0.875rem 1.5rem', borderRadius: '50px' }}>
                    <Plus size={18} />
                    New Project
                </button>
            </div>

            <div className="grid grid-cols-4 gap-8">
                <StatCard label="Active Projects" value="12" icon={ArrowUpRight} trend="up" trendValue="+8.2%" />
                <StatCard label="Integrity Score" value="98%" icon={ShieldCheck} trend="up" trendValue="+0.4%" />
                <StatCard label="Pending Reviews" value="08" icon={Clock} />
                <StatCard label="Audit Compliance" value="100%" icon={Activity} />
            </div>

            <div className="grid grid-cols-12 gap-12">
                <div className="col-span-8">
                    <div className="flex justify-between items-center" style={{ marginBottom: '2rem' }}>
                        <h2>Recent Activity</h2>
                        <button className="text-label" style={{ border: 'none', background: 'transparent', cursor: 'pointer', borderBottom: '1px solid #E5E7EB' }}>View Full History</button>
                    </div>
                    <div>
                        {projects.map(project => (
                            <ProjectRow key={project.id} project={project} onClick={onSelectProject} />
                        ))}
                        <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                            <button className="btn-secondary" style={{ width: '100%', justifyContent: 'center', border: '1px dashed #E5E7EB', background: 'transparent' }}>Load More Projects</button>
                        </div>
                    </div>
                </div>

                <div className="col-span-4">
                    <h2 style={{ marginBottom: '2rem' }}>System Feed</h2>
                    <div className="hub-card" style={{ padding: '0', overflow: 'hidden', border: 'none', background: 'transparent' }}>
                        <div style={{ padding: '0', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                            {[
                                { user: 'Mark R.', action: 'committed', item: 'Dataset_v2.csv', time: '2h ago' },
                                { user: 'Sarah C.', action: 'verified', item: 'Protocol Draft', time: '5h ago' },
                                { user: 'Security', action: 'flagged', item: 'Access Attempt', time: '1d ago' },
                            ].map((item, i) => (
                                <div key={i} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                                    <div style={{ marginTop: '6px', width: '8px', height: '8px', borderRadius: '50%', background: '#E5E7EB' }} />
                                    <div>
                                        <p style={{ fontSize: '0.9rem', lineHeight: '1.5' }}>
                                            <span style={{ fontWeight: 600 }}>{item.user}</span> {item.action} <span style={{ textDecoration: 'underline' }}>{item.item}</span>
                                        </p>
                                        <p className="text-label" style={{ marginTop: '4px', fontSize: '0.7rem' }}>{item.time}</p>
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
