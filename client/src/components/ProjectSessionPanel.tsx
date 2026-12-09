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
  const [view, setView] = useState<'request' | 'server' | 'worker'>('request');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const candidates = files.filter(f => !f.isDirectory && (/\.(?:[cm]?[jt]sx?|py|go|rs|rb)$/.test(f.path) || f.path === 'bin/rails'));
  const entryPath = candidates.some(f => f.path === entry) ? entry : candidates.find(f => f.path === activePath && /\.(?:py|go|rs|rb)$/.test(f.path))?.path || candidates.find(f => f.path === 'bin/rails')?.path || candidates.find(f => /(^|\/)(?:app|server|main)\.py$/.test(f.path) && /(?:from\s+flask\s+import|import\s+flask)/.test(f.content))?.path || candidates.find(f => /(^|\/)server\.[cm]?[jt]s$/.test(f.path))?.path || candidates.find(f => /(^|\/)(?:app|index)\.[cm]?[jt]s$/.test(f.path))?.path || candidates.find(f => f.path === activePath)?.path || candidates[0]?.path || '';
  const workerPath = worker === '__none__' ? '' : worker || candidates.find(f => entryPath.endsWith('.py') ? /(^|\/)worker\.py$/.test(f.path) : /(^|\/)worker\.[jt]s$/.test(f.path))?.path || '';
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
    {!session.active ? <div className="project-session-setup">
      <div className="project-session-heading"><div><h3>Run your project</h3><p>Run a supported project in an isolated session.</p></div><span className="project-session-duration">15 min session</span></div>
      <div className="project-session-start">
        <label>API entry file<select value={entryPath} onChange={event => setEntry(event.target.value)}>{candidates.map(file => <option key={file.path}>{file.path}</option>)}</select></label>
        <label>Worker file <span className="project-session-optional">Optional</span><select value={workerPath || '__none__'} onChange={event => setWorker(event.target.value)}><option value="__none__">No worker</option>{candidates.map(file => <option key={file.path}>{file.path}</option>)}</select></label>
        <button type="button" className="run-button project-session-primary" disabled={busy || !entryPath} onClick={() => void perform('start')}>{busy ? <Spinner /> : 'Start project'}</button>
      </div>
      <p className="project-session-help">Approved packages are ready to use. Restart the session to apply changes.</p>
      <details className="project-session-packages"><summary>Available packages and limitations</summary><p>After the runner image is updated: Express, Fastify, BullMQ, ioredis, Socket.IO, ws, Axios, bcryptjs, cookie-parser, cors, dotenv, express-rate-limit, helmet, Joi, jsonwebtoken, Lodash, nanoid and Zod. Python: Flask, requests, redis and python-dotenv. Optional language images add Go with Gin, Rust with serde and serde_json, and Ruby with Rails. These images need to be built separately and tested. Packages are preinstalled at fixed versions. We check package.json and requirements.txt before starting; other packages are not downloaded. API requests use port 3000. The session has no internet or external database access.</p></details>
    </div> : <>
      <div className="project-session-active"><div><span className="project-session-dot" /> <strong>Running</strong><span className="project-session-expiry">{session.expiresAt ? ` · Ends at ${new Date(session.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}</span></div><button type="button" onClick={() => void perform('stop')} disabled={busy}>Stop session</button></div>
      <div className="project-session-tabs" aria-label="Project session views">
        <button type="button" aria-pressed={view === 'request'} onClick={() => setView('request')}>API request</button>
        <button type="button" aria-pressed={view === 'server'} onClick={() => setView('server')}>Server logs</button>
        <button type="button" aria-pressed={view === 'worker'} onClick={() => setView('worker')}>Worker logs</button>
      </div>
      {view === 'request' ? <div className="project-session-request-view">
        <div className="project-session-request"><select aria-label="HTTP method" value={method} onChange={e => setMethod(e.target.value)}>{['GET','POST','PUT','PATCH','DELETE'].map(value => <option key={value}>{value}</option>)}</select><input aria-label="Request path" value={path} onChange={e => setPath(e.target.value)} placeholder="/jobs" /><button type="button" className="run-button project-session-primary" disabled={busy} onClick={() => void perform('request')}>{busy ? <Spinner /> : 'Send'}</button></div>
        {method !== 'GET' && <textarea aria-label="JSON request body" value={body} onChange={e => setBody(e.target.value)} placeholder={'JSON body, for example {"email":"you@example.com"}'} maxLength={16000} />}
        {response ? <><div className="project-session-section-label">Response</div><pre className="project-session-output">{response}</pre></> : <p className="project-session-hint">Send a request to test your API.</p>}
      </div> : <div className="project-session-log-view"><div className="project-session-log-heading"><span>{view === 'server' ? 'Server output' : 'Worker output'}</span><span>Updates automatically</span></div><pre className="project-session-output">{(view === 'server' ? session.serverLog : session.workerLog) || 'Waiting for output…'}</pre></div>}
    </>}
    {error && <p className="execution-error" role="alert">{error}</p>}
  </div>;
}
