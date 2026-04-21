import React, { useState, useEffect } from 'react';
import {
    SquareActivity, Layers, History, ShieldCheck, Settings, LogOut, Bell, Search, User, Command
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import NotificationDrawer from './NotificationDrawer';
import { getUnreadCount } from '../api/notifications';

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
    <button onClick={onClick} className={`sidebar-item ${active ? 'active' : ''}`}>
        <Icon size={18} strokeWidth={2} />
        <span className="sidebar-label">{label}</span>
    </button>
);

export const Layout = ({ children, activePage, setActivePage, onNavigate }) => {
    const { user, logout } = useAuth();
    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        const fetchCount = () => getUnreadCount().then(r => setUnreadCount(r.data.count)).catch(() => {});
        fetchCount();
        const interval = setInterval(fetchCount, 60000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="hub-container">
            <aside className="hub-sidebar">
                <div className="sidebar-header" style={{ marginBottom: '4rem', display: 'flex', alignItems: 'center', gap: '1rem', paddingLeft: '0.5rem' }}>
                    <div style={{ padding: '8px', background: 'black', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Command size={20} color="white" />
                    </div>
                    <div>
                        <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>ResearchOps</h2>
                        <p className="text-label" style={{ fontSize: '0.65rem', marginTop: '2px' }}>Institutional</p>
                    </div>
                </div>

                <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <p className="text-label" style={{ padding: '0 1rem', marginBottom: '1rem' }}>Platform</p>
                    <SidebarItem icon={SquareActivity} label="Overview" active={activePage === 'dashboard'} onClick={() => setActivePage('dashboard')} />
                    <SidebarItem icon={Layers} label="Projects" active={activePage === 'projects' || activePage === 'project-detail'} onClick={() => setActivePage('projects')} />
                    <SidebarItem icon={History} label="Timeline" active={activePage === 'timeline'} onClick={() => setActivePage('timeline')} />
                    <SidebarItem icon={ShieldCheck} label="Audit Hub" active={activePage === 'audit'} onClick={() => setActivePage('audit')} />
                </nav>

                <div style={{ marginTop: 'auto', paddingTop: '1.5rem', borderTop: '1px solid #F3F4F6' }}>
                    <SidebarItem icon={Settings} label="Settings" onClick={() => { }} />
                    <SidebarItem icon={LogOut} label="Log Out" onClick={() => logout()} />
                </div>
            </aside>

            <div className="hub-main" style={{ position: 'relative' }}>
                <header className="hub-topbar">
                    <div className="search-input-container">
                        <Search className="search-icon" size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                        <input type="text" placeholder="Search..." className="search-input" />
                    </div>

                    <div className="flex items-center gap-6" style={{ gap: '1.5rem' }}>
                        <button onClick={() => setIsNotifOpen(true)} style={{ background: 'white', border: '1px solid #E5E7EB', padding: '0.6rem', borderRadius: '8px', cursor: 'pointer', position: 'relative' }}>
                            <Bell size={18} color="#111827" />
                            {unreadCount > 0 && (
                                <div style={{ position: 'absolute', top: '-6px', right: '-6px', background: '#EF4444', color: 'white', fontSize: '0.65rem', fontWeight: 'bold', width: '18px', height: '18px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </div>
                            )}
                        </button>
                        
                        <NotificationDrawer isOpen={isNotifOpen} onClose={() => setIsNotifOpen(false)} onNavigate={(pid) => { setIsNotifOpen(false); if(onNavigate) onNavigate(pid); }} onMarkAllRead={() => setUnreadCount(0)} />

                        <div style={{ width: '1px', height: '1.5rem', background: '#E5E7EB' }} />

                        <div className="flex items-center gap-3">
                            <div style={{ textAlign: 'right' }}>
                                <p className="text-sm font-bold" style={{ fontSize: '0.85rem' }}>{user?.full_name}</p>
                            </div>
                            <div style={{ width: '36px', height: '36px', background: '#F3F4F6', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #E5E7EB' }}>
                                <User size={18} color="#4B5563" />
                            </div>
                        </div>
                    </div>
                </header>

                <main className="hub-content no-scrollbar">
                    <motion.div key={activePage} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} className="hub-content-inner">
                        {children}
                    </motion.div>
                </main>
            </div>
        </div>
    );
};
