export const token = {
  get: () => { try { return localStorage.getItem('jp_token'); } catch { return null; } },
  set: (t) => { try { t ? localStorage.setItem('jp_token', t) : localStorage.removeItem('jp_token'); } catch { /* storage blocked */ } },
};

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token.get() && { Authorization: `Bearer ${token.get()}` }) },
    body: body && JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Cannot reach the server.');
    err.status = res.status;
    throw err;
  }
  return data;
}
