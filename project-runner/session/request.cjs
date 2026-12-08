let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => raw += chunk);
process.stdin.on('end', async () => {
  try {
    const { method, path, body } = JSON.parse(raw);
    const response = await fetch(`http://127.0.0.1:3000${path}`, {
      method, signal: AbortSignal.timeout(5000),
      ...(body !== undefined && method !== 'GET' ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}),
      redirect: 'manual',
    });
    const reader = response.body?.getReader();
    let bytes = 0, text = '';
    if (reader) for (;;) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.length;
      if (bytes > 32768) { await reader.cancel(); text += '\n[Response truncated]'; break; }
      text += new TextDecoder().decode(part.value, { stream: true });
    }
    process.stdout.write(JSON.stringify({ status: response.status, body: text }));
  } catch { process.stdout.write(JSON.stringify({ error: 'Could not reach the project API on port 3000.' })); }
});
