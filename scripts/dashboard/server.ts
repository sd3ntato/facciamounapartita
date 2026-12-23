import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { read } from './database.ts';
import { render } from './render.ts';
import { summarise } from './summary.ts';

const PORT = 4040;
const HOST = '127.0.0.1';
const page = await readFile(new URL('page.html', import.meta.url));

let reading: Promise<string> | null = null;

async function fresh(): Promise<string> {
  const rows = await read();
  return render(summarise(rows, Date.now()), rows.feedback);
}

function shared(): Promise<string> {
  reading ??= fresh().finally(() => { reading = null; });
  return reading;
}

createServer((request, response) => {
  const names = [`${HOST}:${String(PORT)}`, `localhost:${String(PORT)}`];
  if (!names.includes(request.headers.host ?? '')) {
    response.writeHead(403).end();
    return;
  }
  if (request.url !== '/dati') {
    response.writeHead(request.url === '/' ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' }).end(request.url === '/' ? page : '');
    return;
  }
  shared().then(html => {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(html);
  }, (error: unknown) => {
    console.error(error);
    response.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' }).end('il database non risponde');
  });
}).listen(PORT, HOST, () => { console.log(`http://localhost:${String(PORT)}`); });
