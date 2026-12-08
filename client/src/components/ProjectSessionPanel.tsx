import { useEffect, useState } from 'react';
import { api, type FileEntry } from '../api';
import { getError, Spinner } from './Shared';

type Session = { active: boolean; expiresAt?: number; serverLog?: string; workerLog?: string };
type Props = { projectId: string; token: string; files: FileEntry[]; activePath: string; flush: () => Promise<void> };

export default function ProjectSessionPanel({ projectId, token, files, activePath, flush }: Props) {
  const [session, setSession] = useState<Session>({ active: false });
  const [entry, setEntry] = useState('');
  const [worker, setWorker] = useState('');
  const [method, setMethod] = useState('GET');
  const [path, setPath] = useState('/');
  const [body, setBody] = useState('');
  const [response, setResponse] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const candidates = files.filter(f => !f.isDirectory && /\.(?:[cm]?[jt]sx?)$/.test(f.path));
  const entryPath = candidates.some(f => f.path === entry) ? entry : candidates.find(f => /(^|\/)server\.[jt]s$/.test(f.path))?.path || candidates.find(f => f.path === activePath)?.path || candidates[0]?.path || '';
  const workerPath = worker === '__none__' ? '' : worker || candidates.find(f => /(^|\/)worker\.[jt]s$/.test(f.path))?.path || '';
  const endpoint = `/projects/${projectId}/session`;

  useEffect(() => {
    let mounted = true;
    async function update() {
      try {
        const data = await api<Session>(`${endpoint}/status`, token, 'POST', {});
        if (mounted) setSession(data);
      } catch { /* The start action reports configuration and connection errors. */ }
    }
    void update();
    const timer = window.setInterval(() => { if (session.active) void update(); }, 10000);
    return () => { mounted = false; window.clearInterval(timer); };
  }, [endpoint, token, session.active]);

  async function perform(action: 'start' | 'stop' | 'request') {
    setError('');
    setBusy(true);
    try {
      if (action === 'start') {
        await flush();
        const data = await api<Session>(`${endpoint}/start`, token, 'POST', { entryPath, ...(workerPath ? { workerPath } : {}) });
        setSession(data);
      } else if (action === 'stop') {
        await api(`${endpoint}/stop`, token, 'POST', {});
        setSession({ active: false });
        setResponse('');
      } else {
        let parsed: unknown;
        if (body.trim() && method !== 'GET') {
          try { parsed = JSON.parse(body); } catch { throw new Error('Request body must be valid JSON.'); }
        }
        const data = await api<{ status?: number; body?: string; error?: string }>(`${endpoint}/request`, token, 'POST', { method, path, ...(parsed === undefined ? {} : { body: parsed }) });
        setResponse(data.error || `HTTP ${data.status}\n${data.body || ''}`);
      }
    } catch (err) {
      if (action === 'start') {
        try {
          const current = await api<Session>(`${endpoint}/status`, token, 'POST', {});
          if (current.active) { setSession(current); return; }
        } catch { /* Show the original start error. */ }
      }
      setError(getError(err));
    }
    finally { setBusy(false); }
  }

  return <div className="project-session">
    <p>Run a Node.js or TypeScript API with Express, BullMQ and a private Redis instance. One session is available at a time and stops after 15 minutes.</p>
    {!session.active ? <div className="project-session-start">
      <label>API entry file<select value={entryPath} onChange={event => setEntry(event.target.value)}>{candidates.map(file => <option key={file.path}>{file.path}</option>)}</select></label>
      <label>Worker file<select value={workerPath || '__none__'} onChange={event => setWorker(event.target.value)}><option value="__none__">No worker</option>{candidates.map(file => <option key={file.path}>{file.path}</option>)}</select></label>
      <button type="button" className="run-button" disabled={busy || !entryPath} onClick={() => void perform('start')}>{busy ? <Spinner /> : 'Start project'}</button>
    </div> : <>
      <div className="project-session-active"><span>Session active{session.expiresAt ? ` · ends at ${new Date(session.expiresAt).toLocaleTimeString()}` : ''}</span><button type="button" onClick={() => void perform('stop')} disabled={busy}>Stop session</button></div>
      <p>Changes to files require stopping and starting the session again.</p>
      <div className="project-session-request"><select aria-label="HTTP method" value={method} onChange={e => setMethod(e.target.value)}>{['GET','POST','PUT','PATCH','DELETE'].map(value => <option key={value}>{value}</option>)}</select><input aria-label="Request path" value={path} onChange={e => setPath(e.target.value)} placeholder="/jobs" /><button type="button" className="run-button" disabled={busy} onClick={() => void perform('request')}>Send</button></div>
      {method !== 'GET' && <textarea aria-label="JSON request body" value={body} onChange={e => setBody(e.target.value)} placeholder={'JSON body, for example {"email":"you@example.com"}'} maxLength={16000} />}
      {response && <pre className="project-session-output">{response}</pre>}
      <strong>Server logs</strong><pre className="project-session-output">{session.serverLog || 'Waiting for output…'}</pre>
      {workerPath && <><strong>Worker logs</strong><pre className="project-session-output">{session.workerLog || 'Waiting for output…'}</pre></>}
    </>}
    {error && <p className="execution-error" role="alert">{error}</p>}
  </div>;
}
