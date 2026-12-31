import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';

export default function Auth({ signIn }) {
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleId, setGoogleId] = useState(null);
  const googleRef = useRef(null);

  useEffect(() => { api('/config').then((c) => setGoogleId(c.googleClientId)).catch(() => {}); }, []);

  useEffect(() => {
    if (!googleId) return;
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = () => {
      window.google.accounts.id.initialize({
        client_id: googleId,
        callback: ({ credential }) => api('/auth/google', { method: 'POST', body: { credential } }).then(signIn).catch((e) => setError(e.message)),
      });
      window.google.accounts.id.renderButton(googleRef.current, { theme: 'outline', size: 'large', text: 'continue_with', width: 300 });
    };
    document.body.appendChild(script);
    return () => script.remove();
  }, [googleId]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      signIn(await api(`/auth/${isNew ? 'register' : 'login'}`, { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <h1>Job<span>Pilot</span></h1>
      <p>Track applications, score your resume and see the skills to work on.</p>
      <form onSubmit={submit} className="panel">
        <h2>{isNew ? 'Create account' : 'Sign in'}</h2>
        {isNew && <label>Name<input name="name" required autoComplete="name" /></label>}
        <label>Email<input name="email" type="email" required autoComplete="email" /></label>
        <label>Password<input name="password" type="password" required minLength={isNew ? 8 : undefined} autoComplete={isNew ? 'new-password' : 'current-password'} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : isNew ? 'Create account' : 'Sign in'}</button>
        {googleId && <div ref={googleRef} className="google" />}
        <button type="button" className="link" onClick={() => { setIsNew(!isNew); setError(''); }}>
          {isNew ? 'I already have an account' : 'Create a new account'}
        </button>
      </form>
    </main>
  );
}
