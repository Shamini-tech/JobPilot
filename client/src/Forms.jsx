import { useState } from 'react';
import { api } from './api.js';

function Modal({ title, close, onSubmit, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action) {
    setBusy(true);
    setError('');
    try { await action(); } catch (e) { setError(e.message); setBusy(false); }
  }

  return (
    <div className="overlay" onKeyDown={(e) => e.key === 'Escape' && close()}>
      <form className="panel" role="dialog" aria-modal="true" aria-label={title}
        onSubmit={(e) => { e.preventDefault(); const data = Object.fromEntries(new FormData(e.target)); run(() => onSubmit(data)); }}>
        <h2>{title}</h2>
        {typeof children === 'function' ? children(run) : children}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          <button type="button" onClick={close}>Cancel</button>
          <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}

export function JobForm({ job, close, saved }) {
  const save = async (body) => {
    await api(job._id ? `/jobs/${job._id}` : '/jobs', { method: job._id ? 'PATCH' : 'POST', body });
    saved();
  };
  return (
    <Modal title={job._id ? 'Edit job' : 'Add job'} close={close} onSubmit={save}>
      {(run) => (
        <>
          <label>Company<input name="company" required autoFocus defaultValue={job.company} /></label>
          <label>Role<input name="role" required defaultValue={job.role} /></label>
          <label>Job link<input name="link" type="url" placeholder="https://" defaultValue={job.link} /></label>
          <label>Job description<textarea name="description" rows="6" placeholder="Paste the job description to get a match score" defaultValue={job.description} /></label>
          <label>Notes<textarea name="notes" rows="2" defaultValue={job.notes} /></label>
          {job.match?.matched?.length > 0 && <p><b>Matched:</b> {job.match.matched.join(', ')}</p>}
          {job.match?.missing?.length > 0 && <p><b>Missing:</b> {job.match.missing.join(', ')}</p>}
          {/^https?:\/\//.test(job.link) && <a href={job.link} target="_blank" rel="noopener noreferrer">Open job page ↗</a>}
          {job._id && (
            <button type="button" className="link danger" onClick={() => window.confirm('Delete this job?') && run(async () => { await api(`/jobs/${job._id}`, { method: 'DELETE' }); saved(); })}>
              Delete job
            </button>
          )}
        </>
      )}
    </Modal>
  );
}

export function ResumeForm({ user, close, saved }) {
  return (
    <Modal title="My resume" close={close} onSubmit={async (body) => saved(await api('/me/resume', { method: 'PUT', body }))}>
      <label>Paste your resume as plain text<textarea name="resume" rows="14" autoFocus defaultValue={user.resume} /></label>
    </Modal>
  );
}
