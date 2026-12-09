const http = require('node:http');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { checkDependencies } = require('./dependencies.cjs');

const secret = process.env.PROJECT_RUNNER_SECRET;
if (!secret || secret.length < 32) throw new Error('PROJECT_RUNNER_SECRET must contain at least 32 characters');
const CONTAINER = 'cosmium-project-session';
const IMAGE = process.env.PROJECT_SESSION_IMAGE || 'cosmium-project-session:local';
const TTL_MS = 15 * 60 * 1000;
let session = null;
let busy = false;

function docker(args, input = '') {
  return new Promise((resolve, reject) => {
    const child = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    const timer = setTimeout(() => child.kill('SIGKILL'), 15000);
    child.stdout.on('data', chunk => { stdout += chunk; if (stdout.length > 100000) child.kill('SIGKILL'); });
    child.stderr.on('data', chunk => { stderr += chunk; if (stderr.length > 100000) child.kill('SIGKILL'); });
    child.on('error', error => { clearTimeout(timer); reject(error); });
    child.on('close', code => { clearTimeout(timer); code === 0 ? resolve(stdout) : reject(new Error(stderr.slice(0, 1000) || 'Docker command failed')); });
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}
function validPath(value) {
  return typeof value === 'string' && value.length <= 300 && /^[a-zA-Z0-9_.@/-]+$/.test(value) && !value.startsWith('/') && value.split('/').every(p => p && p !== '.' && p !== '..' && p !== 'node_modules');
}
function matching(data) { return session && session.userId === data.userId && session.projectId === data.projectId; }
async function removeSession() {
  const wasBusy = busy;
  busy = true;
  const old = session;
  session = null;
  if (old?.timer) clearTimeout(old.timer);
  await docker(['rm', '-f', CONTAINER]).catch(() => {});
  busy = wasBusy;
}
async function start(data) {
  if (session || busy) throw new Error('The project runner is busy. Stop the active session or try again later.');
  if (!Array.isArray(data.files) || data.files.length > 100 || !validPath(data.entryPath) || (data.workerPath && !validPath(data.workerPath))) throw new Error('Invalid project files or entry file.');
  let size = 0;
  for (const file of data.files) {
    if (!validPath(file.path) || typeof file.content !== 'string') throw new Error('Invalid project file.');
    size += Buffer.byteLength(file.content);
  }
  if (size > 1024 * 1024 || !data.files.some(f => f.path === data.entryPath) || (data.workerPath && !data.files.some(f => f.path === data.workerPath))) throw new Error('Project files exceed the limit or an entry file is missing.');
  const languageFor = file => {
    if (/\.go$/.test(file)) return 'go';
    if (/\.rs$/.test(file)) return 'rust';
    if (/\.rb$/.test(file) || file === 'bin/rails') return 'ruby';
    if (/\.py$/.test(file)) return 'python';
    if (/\.[cm]?[jt]sx?$/.test(file)) return 'node';
    return null;
  };
  const language = languageFor(data.entryPath);
  if (!language || (data.workerPath && languageFor(data.workerPath) !== language)) throw new Error('Choose supported entry and worker files from the same language.');
  const image = ['go', 'rust', 'ruby'].includes(language) ? `cosmium-project-session-${language}:local` : IMAGE;
  checkDependencies(data.files);
  busy = true;
  try {
    await docker(['run', '-d', '--name', CONTAINER, '--label', 'cosmium.project-session=1', '--network', 'none', '--read-only', '--user', '1000:1000', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--memory', ['go', 'rust', 'ruby'].includes(language) ? '384m' : '256m', '--memory-swap', ['go', 'rust', 'ruby'].includes(language) ? '384m' : '256m', '--cpus', '0.5', '--pids-limit', '80', '--tmpfs', '/workspace:rw,nosuid,nodev,size=48m,uid=1000,gid=1000', '--tmpfs', ['go', 'rust'].includes(language) ? '/tmp:rw,nosuid,nodev,size=192m,uid=1000,gid=1000' : '/tmp:rw,nosuid,nodev,size=16m,uid=1000,gid=1000', '-e', 'PORT=3000', '-e', 'REDIS_HOST=127.0.0.1', '-e', 'REDIS_PORT=6379', '-e', 'REDIS_URL=redis://127.0.0.1:6379', '-e', 'NODE_OPTIONS=--dns-result-order=ipv4first', '-e', 'PYTHONPATH=/workspace', '-e', 'PYTHONDONTWRITEBYTECODE=1', '-e', 'GOPROXY=off', '-e', 'GOSUMDB=off', '-e', 'GOTOOLCHAIN=local', '-e', 'GOFLAGS=-mod=mod', '-e', 'GOCACHE=/tmp/go-cache', '-e', 'GOMODCACHE=/opt/go-modules', '-e', 'CARGO_HOME=/opt/cargo', '-e', 'CARGO_NET_OFFLINE=true', '-e', 'CARGO_TARGET_DIR=/tmp/cargo-target', image]);
    session = { userId: data.userId, projectId: data.projectId, expiresAt: Date.now() + TTL_MS };
    session.timer = setTimeout(() => void removeSession(), TTL_MS);
    await docker(['exec', '-i', CONTAINER, 'node', '/opt/runner/write-files.cjs'], JSON.stringify(data.files));
    await docker(['exec', '-d', CONTAINER, 'redis-server', '--save', '', '--appendonly', 'no', '--bind', '127.0.0.1', '--port', '6379', '--maxmemory', '32mb', '--maxmemory-policy', 'noeviction']);
    const launch = async (file, log) => {
      let command;
      if (language === 'python') command = ['/opt/python/bin/python', '-u', file];
      else if (language === 'go') {
        const directory = file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : '.';
        command = data.files.some(item => item.path === 'go.mod') ? ['go', 'run', directory === '.' ? '.' : `./${directory}`] : ['go', 'run', file];
      }
      else if (language === 'rust') command = data.files.some(item => item.path === 'Cargo.toml') ? ['cargo', 'run', '--offline'] : ['sh', '-c', 'rustc "$1" -o /tmp/cosmium-program && exec /tmp/cosmium-program', 'sh', file];
      else if (language === 'ruby') command = file === 'bin/rails' ? ['ruby', file, 'server', '-b', '127.0.0.1', '-p', '3000'] : ['ruby', file];
      else command = ['/opt/runner/node_modules/.bin/tsx', file];
      return docker(['exec', '-d', '-w', '/workspace', '-e', `LOG_FILE=/workspace/${log}`, CONTAINER, 'sh', '-c', 'exec "$@" > "$LOG_FILE" 2>&1', 'sh', ...command]);
    };
    await launch(data.entryPath, '.cosmium-server.log');
    if (data.workerPath) await launch(data.workerPath, '.cosmium-worker.log');
    return { active: true, expiresAt: session.expiresAt };
  } catch (error) {
    if (session) await removeSession();
    throw error;
  } finally { busy = false; }
}
async function handle(action, data) {
  if (!data || !/^[0-9a-f-]{36}$/i.test(data.userId || '') || !/^[0-9a-f-]{36}$/i.test(data.projectId || '')) throw new Error('Invalid session owner.');
  if (action === 'validate') {
    if (!Array.isArray(data.files) || data.files.length > 100) throw new Error('Invalid project files.');
    let size = 0;
    for (const file of data.files) {
      if (!validPath(file.path) || typeof file.content !== 'string') throw new Error('Invalid project file.');
      size += Buffer.byteLength(file.content);
    }
    if (size > 1024 * 1024) throw new Error('Project files exceed the size limit.');
    checkDependencies(data.files);
    return { valid: true };
  }
  if (action === 'start') return start(data);
  if (!matching(data)) {
    if (action === 'status') return { active: false };
    throw new Error('No active session for this project.');
  }
  if (action === 'stop') { await removeSession(); return { active: false }; }
  if (action === 'status') {
    const state = (await docker(['inspect', '-f', '{{.State.Running}}', CONTAINER]).catch(() => 'false')).trim();
    if (state !== 'true') { await removeSession(); return { active: false }; }
    const read = async name => docker(['exec', CONTAINER, 'sh', '-c', 'test ! -f "$1" || tail -c 16000 "$1"', 'sh', `/workspace/${name}`]).catch(() => '');
    return { active: true, expiresAt: session.expiresAt, serverLog: await read('.cosmium-server.log'), workerLog: await read('.cosmium-worker.log') };
  }
  if (action === 'request') {
    if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(data.method) || typeof data.path !== 'string' || !data.path.startsWith('/') || data.path.length > 1000 || data.path.includes('\n') || JSON.stringify(data.body ?? null).length > 16000) throw new Error('Invalid API request.');
    return JSON.parse(await docker(['exec', '-i', CONTAINER, 'node', '/opt/runner/request.cjs'], JSON.stringify({ method: data.method, path: data.path, body: data.body })));
  }
  throw new Error('Unknown action.');
}
const server = http.createServer((req, res) => {
  const given = Buffer.from(req.headers.authorization || '');
  const expected = Buffer.from(`Bearer ${secret}`);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) { res.writeHead(401).end(); return; }
  if (req.method !== 'POST') { res.writeHead(404).end(); return; }
  let body = '', tooLarge = false;
  req.on('data', chunk => { body += chunk; if (Buffer.byteLength(body) > 1400000) { tooLarge = true; req.destroy(); } });
  req.on('end', async () => {
    if (tooLarge) return;
    res.setHeader('content-type', 'application/json');
    try { const data = JSON.parse(body); res.end(JSON.stringify(await handle(req.url.slice(1), data))); }
    catch (error) { res.writeHead(400); res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Project runner failed.' })); }
  });
});
// Remove an orphaned session from an earlier broker process before accepting work.
void (async () => {
  const label = await docker(['inspect', '-f', '{{ index .Config.Labels "cosmium.project-session" }}', CONTAINER]).catch(() => '');
  if (label.trim() === '1') await docker(['rm', '-f', CONTAINER]).catch(() => {});
  server.listen(Number(process.env.PROJECT_RUNNER_PORT || 8091), '0.0.0.0');
})();
