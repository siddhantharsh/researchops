import React, { useState, useEffect } from 'react';
import { getUsers } from '../api/auth';
import { addMember, removeMember } from '../api/projects';

export default function AddMemberModal({ projectId, existingMembers, piId, onClose, onSuccess }) {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [role, setRole] = useState('researcher');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getUsers()
      .then(res => {
         // Filter out already existing members
         const existingIds = existingMembers.map(m => m.user.id);
         setUsers(res.data.filter(u => !existingIds.includes(u.id)));
      })
      .catch(err => setError(err.response?.data?.error || 'Load failed'))
      .finally(() => setLoading(false));
  }, [existingMembers]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return setError('Select a user');
    setAdding(true);
    setError(null);
    try {
      await addMember(projectId, { user_id: selectedUserId, role });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add member');
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (userId) => {
    if (!window.confirm('Remove member?')) return;
    try {
       await removeMember(projectId, userId);
       onSuccess();
    } catch (err) {
       setError(err.response?.data?.error || 'Failed to remove member');
    }
  };

  const filteredUsers = users.filter(u => u.full_name.toLowerCase().includes(query.toLowerCase()) || u.email.toLowerCase().includes(query.toLowerCase()));

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(10,10,10,0.8)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="hub-card" style={{ width: '100%', maxWidth: '600px', padding: '2rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '1.5rem' }}>Manage Project Access</h2>
        {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}
        
        <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Existing Members</h3>
        <div style={{ maxHeight: '150px', overflowY: 'auto', marginBottom: '1.5rem', background: 'var(--bg-app)', padding: '1rem', borderRadius: '4px' }}>
          {existingMembers.map(m => (
             <div key={m.user.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-light)' }}>
               <div>
                  <div style={{ fontWeight: '500', color: 'var(--text-main)' }}>{m.user.full_name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>{m.user.email} • {m.role}</div>
               </div>
               <button onClick={() => { if(m.user.id !== piId) handleRemove(m.user.id); }} disabled={m.user.id === piId} style={{ background: 'none', border: 'none', color: m.user.id === piId ? 'var(--text-tertiary)' : 'var(--danger)', cursor: m.user.id === piId ? 'not-allowed' : 'pointer' }}>✕</button>
             </div>
          ))}
        </div>

        <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Add New Member</h3>
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
           <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
             <input className="search-input" placeholder="Search unassigned users..." value={query} onChange={e => setQuery(e.target.value)} />
             <select className="search-input" style={{ background: 'var(--bg-app)', color: 'var(--text-main)' }} value={selectedUserId} onChange={e => setSelectedUserId(e.target.value)} required>
                <option value="">-- Select User --</option>
                {filteredUsers.map(u => <option key={u.id} value={u.id}>{u.full_name} ({u.email})</option>)}
             </select>
           </div>
           <div>
             <select className="search-input" style={{ background: 'var(--bg-app)', color: 'var(--text-main)' }} value={role} onChange={e => setRole(e.target.value)}>
               <option value="researcher">Researcher</option>
               <option value="collaborator">Collaborator</option>
               <option value="supervisor">Supervisor</option>

             </select>
           </div>
           <button type="submit" className="btn-primary" disabled={adding || !selectedUserId}>{adding ? 'Adding...' : 'Add'}</button>
        </form>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem' }}>
          <button className="btn-secondary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
