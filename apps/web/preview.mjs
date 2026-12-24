// Local room preview. Keep the design examples out of the deployed game.
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import next from 'next';
import { tsImport } from 'tsx/esm/api';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
process.env.NODE_ENV = 'development';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.NEXT_PUBLIC_SOCKET_URL = '/';
process.env.NEXT_PUBLIC_DESIGN_PREVIEW = '1';

const { createGameServer } = await tsImport('../server/src/game-server.ts', import.meta.url);
const hostname = '127.0.0.1';
const port = Number(process.env.PORT || 3021);
const app = next({ dev: true, webpack: true, hostname, port });
await app.prepare();
const handleNext = app.getRequestHandler();

const demoFiles = new Map([
  ['index.html', 'text/html; charset=utf-8'],
  ['demo.js', 'text/javascript; charset=utf-8'],
  ['demo.css', 'text/css; charset=utf-8'],
  ['dealer-harbor.png', 'image/png'],
  ['breadboard.html', 'text/html; charset=utf-8'],
  ['breadboard-sketch.html', 'text/html; charset=utf-8'],
]);

const { server, close } = createGameServer(async (req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/design') {
    res.writeHead(302, { Location: '/design/' }).end();
    return;
  }
  if (!path.startsWith('/design/')) return handleNext(req, res);

  const file = path.slice('/design/'.length) || 'index.html';
  const type = demoFiles.get(file);
  if (!type) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL('../../design/' + file, import.meta.url));
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(data);
  } catch (error) {
    console.error('Cannot serve design file', file, error);
    res.writeHead(500).end();
  }
});

server.listen(port, hostname, () => console.log(`Game preview on http://${hostname}:${server.address().port}`));
async function shutdown() {
  close();
  await app.close();
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
