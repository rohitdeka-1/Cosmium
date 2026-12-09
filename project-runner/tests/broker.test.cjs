const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');

async function freePort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

test('broker isolates sessions, checks ownership and rejects unsafe paths', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cosmium-broker-test-'));
  const fakeDocker = path.join(dir, 'docker');
  fs.writeFileSync(fakeDocker, `#!/usr/bin/env node\nconst fs=require('fs');const args=process.argv.slice(2);fs.appendFileSync(process.env.DOCKER_TEST_LOG,JSON.stringify(args)+'\\n');if(args[0]==='inspect'){if(args.includes('{{.State.Running}}'))console.log('true');else process.exit(1);}else if(args.includes('/opt/runner/request.cjs'))console.log(JSON.stringify({status:200,body:'ok'}));else if(args[0]==='run')console.log('container-id');`, { mode: 0o755 });
  const port = await freePort();
  const secret = 'a'.repeat(40);
  const child = spawn(process.execPath, [path.join(__dirname, '..', 'broker.cjs')], { env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, DOCKER_TEST_LOG: path.join(dir, 'calls'), PROJECT_RUNNER_SECRET: secret, PROJECT_RUNNER_PORT: String(port) }, stdio: 'ignore' });
  const userId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const projectId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  const post = (action, data, auth = secret) => fetch(`http://127.0.0.1:${port}/${action}`, { method: 'POST', headers: { authorization: `Bearer ${auth}`, 'content-type': 'application/json' }, body: JSON.stringify(data) });
  try {
    let ready = false;
    for (let i = 0; i < 50 && !ready; i++) { try { await post('status', { userId, projectId }); ready = true; } catch { await new Promise(resolve => setTimeout(resolve, 50)); } }
    assert.ok(ready, 'broker started');
    assert.equal((await post('status', { userId, projectId }, 'bad')).status, 401);
    const checked = await post('validate', { userId, projectId, files: [{ path: 'requirements.txt', content: 'Flask==3.1.2' }] });
    assert.equal(checked.status, 200);
    assert.equal((await checked.json()).valid, true);
    const rejected = await post('validate', { userId, projectId, files: [{ path: 'requirements.txt', content: 'Flask==3.0.2' }] });
    assert.equal(rejected.status, 400);
    assert.match((await rejected.json()).error, /3.1.2/);
    assert.equal((await post('validate', { userId, projectId, files: [] }, 'bad')).status, 401);
    assert.equal((await post('start', { userId, projectId, entryPath: '../server.ts', files: [] })).status, 400);
    const unsupported = await post('start', { userId, projectId, entryPath: 'src/server.ts', files: [{ path: 'src/server.ts', content: '' }, { path: 'package.json', content: JSON.stringify({ dependencies: { 'unapproved-package': '1.0.0' } }) }] });
    assert.equal(unsupported.status, 400);
    assert.match((await unsupported.json()).error, /not available/);
    assert.ok(!fs.readFileSync(path.join(dir, 'calls'), 'utf8').split('\n').filter(Boolean).map(JSON.parse).some(args => args[0] === 'run'));

    const start = await post('start', { userId, projectId, entryPath: 'src/server.ts', workerPath: 'src/worker.ts', files: [{ path: 'src/server.ts', content: 'console.log(1)' }, { path: 'src/worker.ts', content: 'console.log(2)' }] });
    assert.equal(start.status, 200);
    assert.equal((await start.json()).active, true);
    assert.equal((await post('start', { userId, projectId, entryPath: 'src/server.ts', files: [] })).status, 400);
    const other = await post('status', { userId: 'cccccccc-cccc-cccc-cccc-cccccccccccc', projectId });
    assert.equal((await other.json()).active, false);
    assert.equal((await post('stop', { userId: 'cccccccc-cccc-cccc-cccc-cccccccccccc', projectId })).status, 400);
    assert.equal((await (await post('request', { userId, projectId, method: 'GET', path: '/jobs' })).json()).status, 200);
    assert.equal((await post('stop', { userId, projectId })).status, 200);
    const pythonStart = await post('start', { userId, projectId, entryPath: 'app.py', workerPath: 'worker.py', files: [{ path: 'app.py', content: 'print("server")' }, { path: 'worker.py', content: 'print("worker")' }] });
    assert.equal(pythonStart.status, 200);
    assert.equal((await pythonStart.json()).active, true);
    assert.equal((await post('stop', { userId, projectId })).status, 200);
    for (const entry of ['main.go', 'src/main.rs', 'bin/rails']) {
      const result = await post('start', { userId, projectId, entryPath: entry, files: [{ path: entry, content: '' }] });
      assert.equal(result.status, 200, entry);
      assert.equal((await post('stop', { userId, projectId })).status, 200);
    }
    const calls = fs.readFileSync(path.join(dir, 'calls'), 'utf8').trim().split('\n').map(JSON.parse);
    const run = calls.find(args => args[0] === 'run');
    assert.ok(run.includes('--read-only') && run.includes('--network') && run.includes('none') && run.includes('--cap-drop') && run.includes('ALL'));
    assert.ok(run.includes('--memory') && run.includes('256m'));
    assert.ok(!run.includes('--privileged'));
    for (const image of ['go', 'rust', 'ruby']) assert.ok(calls.some(args => args[0] === 'run' && args.includes(`cosmium-project-session-${image}:local`) && args.includes('none') && !args.includes('--privileged')));
    assert.ok(calls.some(args => args.includes('/opt/python/bin/python') && args.includes('app.py')));
    assert.ok(calls.some(args => args.includes('/opt/python/bin/python') && args.includes('worker.py')));
    assert.ok(calls.some(args => args.includes('/opt/runner/node_modules/.bin/tsx') && args.includes('src/server.ts')));
  } finally {
    child.kill('SIGTERM');
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
