import React, { useState, useEffect } from 'react';
import { getNotifications, markRead, markAllRead } from '../api/notifications';
import { timeAgo } from '../utils/format';

export default function NotificationDrawer({ isOpen, onClose, onNavigate, onMarkAllRead }) {
  const [notifications, setNotifications] = useState([]);
  
  const fetchNotifs = async () => {
    try {
      const res = await getNotifications();
      setNotifications(res.data);
    } catch(e) {}
  };

  useEffect(() => {
    if (isOpen) fetchNotifs();
  }, [isOpen]);

  const handleRead = async (id) => {
    await markRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? {...n, is_read: 1} : n));
  };

  const handleReadAll = async () => {
    await markAllRead();
    setNotifications(prev => prev.map(n => ({...n, is_read: 1})));
    if (onMarkAllRead) onMarkAllRead();
  };

  if (!isOpen) return null;

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, zIndex: 100 }} onClick={onClose}></div>
      <div style={{ position: 'fixed', top: '70px', right: '1rem', width: '350px', background: 'var(--bg-app)', border: '1px solid var(--border-light)', borderRadius: '8px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.5)', zIndex: 101, maxHeight: '400px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-main)' }}>Notifications {unreadCount > 0 && <span className="badge" style={{ background: 'var(--primary)', color: 'white', marginLeft: '0.5rem' }}>{unreadCount}</span>}</h3>
          <div style={{ display: 'flex', gap: '1rem' }}>
            {unreadCount > 0 && <button onClick={handleReadAll} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.875rem' }}>Mark all read</button>}
          </div>
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
           {notifications.length === 0 ? (
             <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>No notifications</div>
           ) : (
             notifications.map(n => (
               <div key={n.id} style={{ padding: '1rem', borderBottom: '1px solid var(--border-light)', background: n.is_read ? 'transparent' : 'rgba(13, 148, 136, 0.05)', cursor: 'pointer' }} onClick={() => { if(!n.is_read) handleRead(n.id); if(onNavigate) onNavigate(n.project_id); }}>
                 <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <strong style={{ color: 'var(--text-main)', fontSize: '0.875rem' }}>{n.title}</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{timeAgo(n.created_at)}</span>
                 </div>
                 <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{n.body}</div>
               </div>
             ))
           )}
        </div>
      </div>
    </>
  );
}
