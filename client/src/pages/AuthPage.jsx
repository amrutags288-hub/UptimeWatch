import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { signIn } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = isRegister ? form : { email: form.email, password: form.password };
      const res = await api.post(isRegister ? '/auth/register' : '/auth/login', body);
      signIn(res.data);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-art" aria-hidden="true">
        <div className="auth-art-inner">
          <h1>Know when your site goes down before your customers do.</h1>
          <p>UptimeWatch checks your websites and APIs around the clock and opens an incident the moment one stops responding.</p>
          <div className="heartbeat big">
            {[40, 55, 48, 62, 44, 58, 100, 100, 52, 46, 60, 50, 57, 43, 64, 49, 54, 61, 47, 56].map((h, i) => (
              <span key={i} className={`tick ${h === 100 ? 'down' : 'up'}`} style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
      </div>
      <form className="auth-form" onSubmit={submit}>
        <h2>{isRegister ? 'Create your account' : 'Sign in'}</h2>
        {error && <p className="alert" role="alert">{error}</p>}
        {isRegister && <label>Name<input value={form.name} onChange={set('name')} required maxLength={60} autoFocus /></label>}
        <label>Email<input type="email" value={form.email} onChange={set('email')} required autoFocus={!isRegister} /></label>
        <label>Password<input type="password" value={form.password} onChange={set('password')} required minLength={isRegister ? 8 : undefined} />
          {isRegister && <small>At least 8 characters</small>}
        </label>
        <button className="btn primary wide" disabled={busy}>{busy ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}</button>
        <p className="switch">
          {isRegister ? <>Already have an account? <Link to="/login">Sign in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}
        </p>
      </form>
    </div>
  );
}
