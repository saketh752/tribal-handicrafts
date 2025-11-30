import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './style.css';

const ROLES = [
  { id: 'admin', label: 'Admin' },
  { id: 'artisan', label: 'Artisan' },
  { id: 'customer', label: 'Customer' },
  { id: 'consultant', label: 'Cultural Consultant' }
];

export default function Login(){
  const navigate = useNavigate();
  const params = useParams();
  const initialRole = params.role || '';
  const [role, setRole] = useState(initialRole);
  const [mode, setMode] = useState('login'); // login | register | forgot
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [mobile, setMobile] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function doRegister(){
    setError(null);
    if (!firstName || !lastName || !mobile || !email || !password || !confirm) return setError('Please fill all fields');
    if (password !== confirm) return setError('Passwords do not match');
    setLoading(true);
    // try server register then fallback to localStorage
    try {
      const base = process.env.REACT_APP_API_URL || 'http://localhost:4000';
      const res = await fetch(base + '/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, mobile, email, password, role })
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || 'register failed');
      // success: save session
      localStorage.setItem('session', JSON.stringify({ user: j.user }));
      navigate('/');
    } catch (err) {
      // fallback demo: store in localStorage
      const users = JSON.parse(localStorage.getItem('demo_users') || '[]');
      if (users.find(u => u.email === email)){
        setError('User already exists (demo local fallback)');
        setLoading(false);
        return;
      }
      const u = { id: 'local_'+Date.now(), firstName, lastName, mobile, email, password, role };
      users.push(u);
      localStorage.setItem('demo_users', JSON.stringify(users));
      localStorage.setItem('session', JSON.stringify({ user: u }));
      navigate('/');
    }
  }

  async function doLogin(){
    setError(null);
    if (!email || !password) return setError('Please enter email and password');
    setLoading(true);
    try {
      const base = process.env.REACT_APP_API_URL || 'http://localhost:4000';
      const res = await fetch(base + '/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || 'login failed');
      localStorage.setItem('session', JSON.stringify({ user: j.user }));
      navigate('/');
    } catch (err) {
      // fallback to local demo
      const users = JSON.parse(localStorage.getItem('demo_users') || '[]');
      const u = users.find(x => x.email === email && x.password === password && x.role === role);
      if (u) { localStorage.setItem('session', JSON.stringify({ user: u })); navigate('/'); return; }
      setError('Login failed (server or creds).');
    } finally { setLoading(false); }
  }

  function resetForm(){ setEmail(''); setPassword(''); setFirstName(''); setLastName(''); setMobile(''); setConfirm(''); setError(null); }

  return (
    <div className="login-page container">
      <div className="login-card">
        <div className="login-brand">
          <div className="logo">🌿</div>
          <div>
            <h2>Tribal Handicrafts</h2>
            <div className="subtitle">Who are you?</div>
          </div>
        </div>

        {!role ? (
          <div className="role-grid">
            {ROLES.map(r => (
              <button key={r.id} className="role-btn" onClick={() => { setRole(r.id); setMode('login'); }}>
                <div className="role-label">{r.label}</div>
                <div className="role-desc small">
                  {r.id === 'admin' && 'Manage website & transactions'}
                  {r.id === 'artisan' && 'Create and update listings'}
                  {r.id === 'customer' && 'Buy handcrafted items'}
                  {r.id === 'consultant' && 'Cultural consultant / educator'}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="auth-form">
            <div className="role-picked">{ROLES.find(r=>r.id===role)?.label}</div>
            <div className="mode-switch">
              <button className={mode==='login' ? 'active' : ''} onClick={() => { setMode('login'); resetForm(); }}>Login</button>
              <button className={mode==='register' ? 'active' : ''} onClick={() => { setMode('register'); resetForm(); }}>Register</button>
              <button className={mode==='forgot' ? 'active' : ''} onClick={() => { setMode('forgot'); resetForm(); }}>Forgot</button>
            </div>

            {error && <div className="error">{error}</div>}

            {(mode === 'login' || mode==='forgot') && (
              <>
                <label>Email or username</label>
                <input value={email} onChange={e => setEmail(e.target.value)} placeholder="email@domain.com" />
                {mode === 'login' && (
                  <>
                    <label>Password</label>
                    <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="password" />
                  </>
                )}
                <div className="auth-actions">
                  {mode === 'login' ? (
                    <button onClick={doLogin} disabled={loading}>Sign in</button>
                  ) : (
                    <button onClick={() => alert('Forgot password flow (demo) — implement email reset)')}>Send reset link</button>
                  )}
                </div>
              </>
            )}

            {mode === 'register' && (
              <>
                <label>First name</label>
                <input value={firstName} onChange={e => setFirstName(e.target.value)} />
                <label>Last name</label>
                <input value={lastName} onChange={e => setLastName(e.target.value)} />
                <label>Mobile</label>
                <input value={mobile} onChange={e => setMobile(e.target.value)} placeholder="+919999999999" />
                <label>Email</label>
                <input value={email} onChange={e => setEmail(e.target.value)} placeholder="email@domain.com" />
                <label>Create password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} />
                <label>Confirm password</label>
                <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} />
                <div className="auth-actions">
                  <button onClick={doRegister} disabled={loading}>Create account</button>
                </div>
              </>
            )}

            <div style={{ marginTop: 8, display: 'flex', gap: 8, justifyContent: 'space-between' }}>
              <button className="link" onClick={() => { setRole(''); resetForm(); }}>Change role</button>
              <button className="link" onClick={() => { navigate('/'); }}>Skip (demo)</button>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
