import { useEffect, useState } from 'react';
import { api, token } from './api.js';
import Auth from './Auth.jsx';
import Board from './Board.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token.get()));

  useEffect(() => {
    if (!token.get()) return;
    api('/me').then(setUser).catch(() => token.set(null)).finally(() => setLoading(false));
  }, []);

  const signIn = (session) => { token.set(session.token); setUser(session.user); };
  const signOut = () => { token.set(null); setUser(null); };

  if (loading) return <p className="center">Loading…</p>;
  return user ? <Board user={user} setUser={setUser} signOut={signOut} /> : <Auth signIn={signIn} />;
}
