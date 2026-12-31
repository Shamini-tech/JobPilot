import { useEffect, useState } from 'react';
import { api } from './api.js';
import { JobForm, ResumeForm } from './Forms.jsx';

export const STATUSES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];
const level = (score) => (score >= 70 ? 'good' : score >= 40 ? 'fair' : 'low');

export default function Board({ user, setUser, signOut }) {
  const [jobs, setJobs] = useState([]);
  const [editing, setEditing] = useState(null); // a job, {} for a new one, or null
  const [resumeOpen, setResumeOpen] = useState(false);
  const [error, setError] = useState('');

  const handle = (e) => (e.status === 401 ? signOut() : setError(e.message));
  const load = () => api('/jobs').then(setJobs).catch(handle);
  useEffect(() => { load(); }, []);

  async function move(id, status) {
    const before = jobs;
    if (!before.some((j) => j._id === id && j.status !== status)) return;
    setJobs(before.map((j) => (j._id === id ? { ...j, status } : j)));
    try { await api(`/jobs/${id}`, { method: 'PATCH', body: { status } }); setError(''); }
    catch (e) { setJobs(before); handle(e); }
  }

  const count = (s) => jobs.filter((j) => j.status === s).length;

  // Skills most often missing across saved jobs.
  const gaps = Object.entries(jobs.flatMap((j) => j.match?.missing || []).reduce((acc, s) => ({ ...acc, [s]: (acc[s] || 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <>
      <header>
        <h1>Job<span>Pilot</span></h1>
        <div>
          <span className="hello">Hi, {user.name}</span>
          <button onClick={() => setResumeOpen(true)}>My resume</button>
          <button className="primary" onClick={() => setEditing({})}>+ Add job</button>
          <button className="link" onClick={signOut}>Sign out</button>
        </div>
      </header>

      {!user.resume && <p className="notice">Add your resume under <b>My resume</b> to get match scores.</p>}
      {error && <p className="error notice" role="alert">{error}</p>}
      {gaps.length > 0 && (
        <p className="gaps"><b>Skills to work on:</b> {gaps.map(([s, n]) => <span key={s}>{s} × {n}</span>)}</p>
      )}

      <main className="board">
        {STATUSES.map((status) => (
          <section key={status} aria-label={status}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => move(e.dataTransfer.getData('text/plain'), status)}>
            <h2>{status} <small>{count(status)}</small></h2>
            {jobs.filter((j) => j.status === status).map((job) => (
              <article key={job._id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', job._id)}>
                <button className="title" onClick={() => setEditing(job)}><b>{job.role}</b><span>{job.company}</span></button>
                {job.match?.score != null && <span className={`score ${level(job.match.score)}`}>{job.match.score}% match</span>}
                {job.match?.missing?.length > 0 && <p>Missing: {job.match.missing.slice(0, 4).join(', ')}</p>}
                <select aria-label={`Status of ${job.role}`} value={job.status} onChange={(e) => move(job._id, e.target.value)}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </article>
            ))}
          </section>
        ))}
      </main>

      {editing && <JobForm job={editing} close={() => setEditing(null)} saved={() => { setEditing(null); load(); }} />}
      {resumeOpen && <ResumeForm user={user} close={() => setResumeOpen(false)} saved={(u) => { setUser(u); setResumeOpen(false); load(); }} />}
    </>
  );
}
