// Thin fetch helpers — all endpoints are proxied by Vite to the Express server.

const json = async (res) => {
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return res.json();
  const text = await res.text();
  return { _raw: text };
};

export async function askCodeCopilot({ question, history, documentIds = [] }) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, history, documentIds }),
  });
  const data = await json(res);
  if (!res.ok) throw new Error(data.error || 'Chat request failed');
  return data;
}

// Upload a site log, PDF, or text file so the Code Copilot chat can answer
// questions grounded in it. Returns { id, filename, chars, preview }.
export async function uploadDocument(file) {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch('/api/documents', { method: 'POST', body: fd });
  const data = await json(res);
  if (!res.ok) throw new Error(data.error || 'Document upload failed');
  return data;
}

export async function listDocuments() {
  const res = await fetch('/api/documents');
  const data = await json(res);
  if (!res.ok) throw new Error(data.error || 'Could not list documents');
  return data;
}

export async function deleteDocument(id) {
  const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' });
  return json(res);
}

export async function analyzeDelays({ logs, region, documentIds = [] }) {
  const res = await fetch('/api/delay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ logs, region, documentIds }),
  });
  const data = await json(res);
  if (!res.ok) throw new Error(data.error || 'Delay analysis failed');
  return data;
}

export async function inspectSitePhoto({ file, base64 }) {
  // Prefer multipart file upload (cleaner, server can store the file for the ticket)
  if (file) {
    const fd = new FormData();
    fd.append('photo', file);
    const res = await fetch('/api/hazard', { method: 'POST', body: fd });
    const data = await json(res);
    if (!res.ok) throw new Error(data.error || 'Hazard check failed');
    return data;
  }
  // Otherwise fall back to base64 in JSON
  const res = await fetch('/api/hazard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64: base64 }),
  });
  const data = await json(res);
  if (!res.ok) throw new Error(data.error || 'Hazard check failed');
  return data;
}

export async function getCorpus() {
  const res = await fetch('/api/chat/corpus');
  const data = await json(res);
  if (!res.ok) throw new Error('Could not load corpus');
  return data;
}

export async function getSnowflakeDashboard() {
  const res = await fetch('/api/snowflake');
  const data = await json(res);
  if (!res.ok) throw new Error(data.error || 'Could not load Snowflake dashboard');
  return data;
}

export async function getHealth() {
  try {
    const res = await fetch('/api/health');
    return await res.json();
  } catch {
    return { ok: false };
  }
}
