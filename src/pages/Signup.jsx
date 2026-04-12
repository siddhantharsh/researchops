import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { signup as signupApi } from '../api/auth';

export default function Signup({ onSuccess, onLogin }) {
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    full_name: '', email: '', password: '', institution: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Inline validation states
  const nameHasNumbers = /\d/.test(formData.full_name);
  const passwordTooShort = formData.password.length > 0 && formData.password.length < 8;
  const passwordOk = formData.password.length >= 8;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (nameHasNumbers) return setError('Name should not contain numbers');
    if (!passwordOk) return setError('Password must be at least 8 characters');
    setError('');
    setLoading(true);
    try {
      const res = await signupApi(formData);
      login(res.data.token, res.data.user);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  const fieldHint = (show, message, type = 'warning') => {
    if (!show) return null;
    const color = type === 'success' ? '#059669' : '#F59E0B';
    return <div style={{ fontSize: '0.75rem', color, marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
      {type === 'success' ? '✓' : '⚠'} {message}
    </div>;
  };

  return (
    <div className="landing-hero-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg-app)' }}>
      <div className="hub-card" style={{ width: '100%', maxWidth: '400px', padding: '2rem' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', fontFamily: 'var(--font-display)' }}>Create Account</h2>
        
        {error && (
          <div style={{ padding: '0.75rem', background: 'var(--bg-card)', border: '1px solid var(--danger)', color: 'var(--danger)', borderRadius: '4px', marginBottom: '1rem', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Full Name</label>
            <input type="text" className="search-input" style={{ width: '100%', padding: '0.75rem', borderColor: nameHasNumbers ? '#F59E0B' : undefined }} value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} required />
            {fieldHint(nameHasNumbers, 'Name should contain only letters and spaces')}
          </div>
          <div>
            <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Email</label>
            <input type="email" className="search-input" style={{ width: '100%', padding: '0.75rem' }} value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
          </div>
          <div>
            <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Password</label>
            <input type="password" className="search-input" style={{ width: '100%', padding: '0.75rem', borderColor: passwordTooShort ? '#F59E0B' : passwordOk ? '#059669' : undefined }} value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required />
            {fieldHint(passwordTooShort, 'Must be at least 8 characters')}
            {fieldHint(passwordOk, 'Password strength: OK', 'success')}
          </div>
          <div>
            <label className="text-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Institution</label>
            <input type="text" className="search-input" style={{ width: '100%', padding: '0.75rem' }} value={formData.institution} onChange={e => setFormData({...formData, institution: e.target.value})} required />
          </div>
          <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem', padding: '0.75rem', justifyContent: 'center' }} disabled={loading || nameHasNumbers}>
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>
        
        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem' }}>
          <span style={{ color: 'var(--text-tertiary)' }}>Already have an account? </span>
          <button onClick={onLogin} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontFamily: 'inherit' }}>
            Log in
          </button>
        </div>
      </div>
    </div>
  );
}
