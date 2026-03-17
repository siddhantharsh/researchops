import React, { useState } from 'react';
import {
    ArrowLeft,
    Share2,
    Lock,
    FileText,
    Plus,
    MoreVertical,
    ShieldCheck,
    Type,
    Bold,
    Italic,
    List,
    Save,
    Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const StageTracker = ({ currentStage }) => {
    const stages = ["Proposal", "Data Collection", "Analysis", "Draft", "Review", "Submission"];
    const currentIndex = stages.indexOf(currentStage);

    return (
        <div style={{ display: 'flex', alignItems: 'center', padding: '2rem 0', justifyContent: 'space-between', borderBottom: '1px solid #E5E7EB', marginBottom: '3rem' }}>
            {stages.map((stage, index) => (
                <React.Fragment key={stage}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 1 }}>
                        <div style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            background: index <= currentIndex ? '#111827' : '#E5E7EB',
                            border: '2px solid white',
                            boxShadow: '0 0 0 2px ' + (index <= currentIndex ? '#111827' : 'transparent'),
                            transition: 'all 0.3s ease'
                        }} />
                        <span style={{
                            marginTop: '1rem',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: index <= currentIndex ? '#111827' : '#9CA3AF',
                        }}>{stage}</span>
                    </div>
                    {index < stages.length - 1 && (
                        <div style={{ flex: 1, height: '2px', background: '#F3F4F6', margin: '0 1rem', marginBottom: '1.5rem', position: 'relative' }}>
                            <div style={{ width: index < currentIndex ? '100%' : '0%', height: '100%', background: '#111827', transition: 'width 0.5s ease' }} />
                        </div>
                    )}
                </React.Fragment>
            ))}
        </div>
    );
};

// Document Editor Component
const WorkspaceEditor = () => {
    return (
        <div style={{ background: 'white', borderRadius: '12px', border: '1px solid #E5E7EB', minHeight: '600px', display: 'flex', flexDirection: 'column', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.02)' }}>
            {/* Toolbar */}
            <div style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid #E5E7EB', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button className="btn-secondary" style={{ padding: '0.4rem', border: 'none' }}><Bold size={16} /></button>
                <button className="btn-secondary" style={{ padding: '0.4rem', border: 'none' }}><Italic size={16} /></button>
                <div style={{ width: '1px', height: '20px', background: '#E5E7EB', margin: '0 0.5rem' }} />
                <button className="btn-secondary" style={{ padding: '0.4rem', border: 'none' }}><Type size={16} /></button>
                <button className="btn-secondary" style={{ padding: '0.4rem', border: 'none' }}><List size={16} /></button>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <span className="text-label" style={{ fontSize: '0.7rem' }}>Last saved 2m ago</span>
                    <button className="btn-primary" style={{ padding: '0.4rem 1rem', fontSize: '0.8rem' }}><Save size={14} /> Save</button>
                </div>
            </div>

            {/* Editor Area */}
            <div style={{ flex: 1, padding: '3rem 4rem', outline: 'none' }} contentEditable suppressContentEditableWarning>
                <h1>Research Protocol: Phase 2</h1>
                <p style={{ color: '#6B7280', marginBottom: '2rem' }}>Principal Investigator: Dr. Sarah Chen</p>

                <h2>1. Abstract</h2>
                <p style={{ lineHeight: '1.8', marginBottom: '1.5rem' }}>
                    This study aims to quantify the effects of post-quantum cryptographic entanglement on simulated neural networks.
                    Using the standard coherence model, we observe...
                </p>

                <h2>2. Methodology</h2>
                <p style={{ lineHeight: '1.8', marginBottom: '1.5rem' }}>
                    Data collection will proceed in three stages. First, baseline neural firing rates are established using the standard kit.
                    Second, quantum interference is introduced via the entanglement bridge...
                </p>

                <div style={{ padding: '1rem', background: '#F9FAFB', borderLeft: '3px solid #111827', margin: '2rem 0', fontStyle: 'italic' }}>
                    Note: Ensure compliance with Ethical Standard A-12 before initiating Stage 2.
                </div>
            </div>
        </div>
    );
};

export const ProjectDetail = ({ projectId, onBack }) => {
    const [activeTab, setActiveTab] = useState('workspace'); // Default to workspace as requested

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button onClick={onBack} className="btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', border: 'none', background: 'transparent', paddingLeft: 0 }}>
                    <ArrowLeft size={16} /> Back to Projects
                </button>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button className="btn-secondary">Share</button>
                    <button className="btn-primary"><Lock size={16} /> Secure Stage</button>
                </div>
            </div>

            <div className="grid grid-cols-12 gap-12">
                <div className="col-span-8">
                    <section style={{ marginBottom: '2rem' }}>
                        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'center' }}>
                            <span className="badge badge-gray">Active Mission</span>
                            <span className="text-label">ID: PRJ-902</span>
                        </div>
                        <h1 style={{ marginBottom: '1rem', fontSize: '2.5rem', lineHeight: '1.1' }}>Neural Plasticity in<br />Post-Quantum Computing</h1>
                        <p style={{ color: '#4B5563', fontSize: '1.125rem', lineHeight: '1.6', maxWidth: '700px' }}>
                            Investigating the intersection of biological neural adaptation and quantum processing architectures.
                        </p>
                    </section>

                    <StageTracker currentStage="Data Collection" />

                    <div>
                        <div style={{ display: 'flex', gap: '2rem', borderBottom: '1px solid #E5E7EB', marginBottom: '2rem' }}>
                            {['workspace', 'artifacts', 'analysis'].map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className="text-label"
                                    style={{
                                        padding: '0 0 1rem 0',
                                        border: 'none',
                                        background: 'transparent',
                                        cursor: 'pointer',
                                        color: activeTab === tab ? '#111827' : '#9CA3AF',
                                        borderBottom: activeTab === tab ? '2px solid #111827' : '2px solid transparent',
                                        textTransform: 'capitalize',
                                        fontSize: '0.9rem',
                                        letterSpacing: '0'
                                    }}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>

                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activeTab}
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -5 }}
                            >
                                {activeTab === 'workspace' && <WorkspaceEditor />}

                                {activeTab === 'artifacts' && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                            <h3>Key Artifacts</h3>
                                            <button className="btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}><Plus size={14} /> Add File</button>
                                        </div>
                                        {[
                                            { name: "Raw_Sensor_Data_Batch_01.csv", ver: "v24.0.1", owner: "Mark R.", size: "4.2 GB", date: "Today" },
                                            { name: "Neural_Complexity_Model.json", ver: "v3.2.0", owner: "Elena V.", size: "156 KB", date: "Yesterday" },
                                        ].map((art, i) => (
                                            <div key={i} className="hub-card" style={{ padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: '12px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                    <div style={{ padding: '0.5rem', background: '#F3F4F6', borderRadius: '6px' }}>
                                                        <FileText size={18} color="#4B5563" />
                                                    </div>
                                                    <div>
                                                        <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{art.name}</p>
                                                        <p style={{ fontSize: '0.75rem', color: '#6B7280' }}>{art.size} • {art.owner}</p>
                                                    </div>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
                                                    <span style={{ fontSize: '0.75rem', padding: '2px 6px', background: '#F3F4F6', borderRadius: '4px', color: '#6B7280', fontWeight: 600 }}>{art.ver}</span>
                                                    <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{art.date}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {activeTab === 'analysis' && (
                                    <div className="hub-card" style={{ textAlign: 'center', padding: '4rem', color: '#9CA3AF' }}>
                                        <p>Analysis modules are compiling...</p>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>

                <div className="col-span-4" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', marginTop: '2rem' }}>
                    <div className="hub-card" style={{ background: '#111827', color: 'white', border: 'none' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                            <div>
                                <h3 style={{ color: 'white', marginBottom: '4px' }}>Compliance Level</h3>
                                <p style={{ fontSize: '0.8rem', opacity: 0.7 }}>Automated integrity checks.</p>
                            </div>
                            <ShieldCheck size={20} color="white" />
                        </div>
                        <div style={{ fontSize: '3rem', fontWeight: 600, lineHeight: 1, marginBottom: '1rem' }}>98.2%</div>
                        <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.2)', borderRadius: '2px' }}>
                            <div style={{ width: '98.2%', height: '100%', background: 'white', borderRadius: '2px' }} />
                        </div>
                    </div>

                    <div className="hub-card">
                        <h3 style={{ marginBottom: '1.5rem', fontSize: '1rem' }}>Project Team</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {[1, 2, 3].map(i => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#F3F4F6' }} />
                                    <div style={{ flex: 1 }}>
                                        <p style={{ fontSize: '0.85rem', fontWeight: 600 }}>Team Member {i}</p>
                                        <p style={{ fontSize: '0.75rem', color: '#6B7280' }}>Researcher</p>
                                    </div>
                                </div>
                            ))}
                            <button className="btn-secondary" style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}>Manage Access</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
