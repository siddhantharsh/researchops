import React from 'react';
import {
    ShieldCheck,
    Download,
    CheckCircle2,
    Plus,
    ExternalLink,
    Search,
    FileCheck,
    AlertTriangle
} from 'lucide-react';
import { motion } from 'framer-motion';

const AuditPackageCard = ({ pkg }) => (
    <div
        className="hub-card"
        style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}
    >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <div style={{ width: '3rem', height: '3rem', background: '#F9FAFB', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #E5E7EB' }}>
                    <FileCheck size={20} color="#111827" />
                </div>
                <div>
                    <h4 style={{ fontSize: '1rem', fontWeight: 600 }}>{pkg.title}</h4>
                    <p className="text-label" style={{ marginTop: '2px' }}>{pkg.id}</p>
                </div>
            </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '1rem', background: '#F9FAFB', borderRadius: '8px' }}>
            <div className="flex justify-between items-center text-sm">
                <span style={{ color: '#6B7280', fontSize: '0.85rem' }}>Author</span>
                <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{pkg.author}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
                <span style={{ color: '#6B7280', fontSize: '0.85rem' }}>Hash Verify</span>
                <span style={{ color: '#059669', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <CheckCircle2 size={12} /> Valid
                </span>
            </div>
        </div>

        <button className="btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
            Download Report
        </button>
    </div>
);

export const AuditHub = () => {
    const packages = [
        { id: "AUD-10029", title: "Neural Plasticity Mid-Stage", date: "2h ago", author: "Sarah Chen" },
        { id: "AUD-10028", title: "Autonomous Transit Q1 Report", date: "1d ago", author: "James Miller" },
    ];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '1rem' }}>
                <div>
                    <h1 style={{ marginBottom: '0.5rem' }}>Audit Hub</h1>
                    <p style={{ color: '#6B7280', fontSize: '1.125rem' }}>Institutional compliance and immutable records.</p>
                </div>
                <button className="btn-primary">
                    <Plus size={18} />
                    New Compliance Request
                </button>
            </div>

            <div className="grid grid-cols-12 gap-12">
                <div className="col-span-8">
                    <div className="flex justify-between items-center" style={{ marginBottom: '2rem' }}>
                        <h2>Audit History</h2>
                        <div className="search-input-container">
                            <Search className="search-icon" size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                            <input type="text" placeholder="Search records..." className="search-input" />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        {packages.map((pkg, i) => (
                            <AuditPackageCard key={i} pkg={pkg} />
                        ))}
                    </div>
                </div>

                <div className="col-span-4">
                    <h2 style={{ marginBottom: '2rem' }}>System Status</h2>
                    <div className="hub-card" style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                        {[
                            { name: "Global Encryption", status: "Active - RSA 4096", icon: CheckCircle2, color: "#059669" },
                            { name: "Backup Node", status: "Synced 2m ago", icon: CheckCircle2, color: "#059669" },
                            { name: "Anomalies", status: "0 Detected", icon: CheckCircle2, color: "#059669" },
                        ].map((stat, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.5rem 0', borderBottom: i < 2 ? '1px solid #F3F4F6' : 'none' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <stat.icon size={18} color={stat.color} />
                                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{stat.name}</span>
                                </div>
                                <span style={{ fontSize: '0.85rem', color: '#6B7280' }}>{stat.status}</span>
                            </div>
                        ))}
                    </div>

                    <div style={{ marginTop: '2rem', padding: '1.5rem', background: '#eff6ff', borderRadius: '12px', border: '1px solid #dbeafe' }}>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                            <AlertTriangle size={18} color="#2563EB" style={{ marginTop: '2px' }} />
                            <div>
                                <h4 style={{ color: '#1E3A8A', fontSize: '0.9rem', marginBottom: '4px' }}>Auditor Note</h4>
                                <p style={{ fontSize: '0.8rem', color: '#1E40AF', lineHeight: '1.5' }}>
                                    Annual institutional review is scheduled for next week. Ensure all draft protocols are finalized.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
