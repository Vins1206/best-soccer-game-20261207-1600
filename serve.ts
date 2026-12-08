// Serve game/ on http://localhost:8080 for local play-testing.
// Node 22, standard library only. Usage: node serve.ts
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, 'game');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

const server = createServer(async (req, res) => {
  const raw = (req.url || '/').split('?')[0];
  const path = raw === '/' ? '/index.html' : raw;
  const ext = path.slice(path.lastIndexOf('.'));
  try {
    const data = await readFile(join(root, path));
    res.writeHead(200, { 'Content-Type': types[ext] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});

server.listen(8080, () => console.log('Harbor Lights at http://localhost:8080'));
