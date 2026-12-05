import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { networkInterfaces } from 'node:os';
const lan = process.argv.includes('--lan');
const host = lan ? '0.0.0.0' : '127.0.0.1';
const port = lan ? 4180 : 4173;
const root = path.resolve('dist');
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.json':'application/json', '.woff2':'font/woff2' };
const server = http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control':'no-cache' });
    res.end(body);
  } catch { res.writeHead(404); res.end('Not found'); }
});
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. Close the other Skyhop server or use the one already running.` : error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log(`Skyhop: http://127.0.0.1:${port}/`);
  if (lan) {
    console.log('\nOpen one of these addresses on a device connected to the same Wi-Fi/router:');
    let found = false;
    for (const [name, addresses] of Object.entries(networkInterfaces())) {
      for (const address of addresses || []) {
        if (address.family !== 'IPv4' || address.internal || address.address.startsWith('169.254.')) continue;
        console.log(`  http://${address.address}:${port}/  (${name})`);
        found = true;
      }
    }
    if (!found) console.log('Connect to Wi-Fi or Ethernet, then restart this launcher.');
    console.log('\nIf Windows asks, allow Node.js on PRIVATE networks.');
    console.log('Keep this window open. Press Ctrl+C to stop sharing.');
  }
});
