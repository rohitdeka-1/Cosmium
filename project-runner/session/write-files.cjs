const fs = require('node:fs');
const path = require('node:path');
let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => raw += chunk);
process.stdin.on('end', () => {
  const files = JSON.parse(raw);
  for (const file of files) {
    // The broker validates paths too; keep the container check independent.
    if (!/^[a-zA-Z0-9_.@/-]+$/.test(file.path) || file.path.startsWith('/') || file.path.split('/').some(p => !p || p === '.' || p === '..' || p === 'node_modules')) throw new Error('Invalid workspace path');
    const destination = path.join('/workspace', file.path);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, file.content, { flag: 'wx' });
  }
  fs.symlinkSync('/opt/runner/node_modules', '/workspace/node_modules');
});
