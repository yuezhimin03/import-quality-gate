import http from 'node:http';
import { ImportQueue, inspectRows } from './import-engine.mjs';
const queue = new ImportQueue();
const json = (res, status, data) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type,idempotency-key' }); res.end(JSON.stringify(data)); };
const body = (req) => new Promise((resolve, reject) => { let raw = ''; req.on('data', (part) => raw += part); req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(Object.assign(new Error('invalid JSON'), { status: 400 })); } }); });
http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  const url = new URL(req.url, 'http://localhost');
  try {
    if (req.method === 'GET' && url.pathname === '/health') return json(res, 200, { ok: true, workers: 2 });
    if (req.method === 'GET' && url.pathname === '/api/jobs') return json(res, 200, { items: queue.list() });
    const payload = await body(req);
    if (req.method === 'POST' && url.pathname === '/api/imports/preview') return json(res, 200, inspectRows(payload.rows || []));
    if (req.method === 'POST' && url.pathname === '/api/imports') { const result = queue.create(payload.rows || [], req.headers['idempotency-key']); return json(res, result.replayed ? 200 : 202, result); }
    return json(res, 404, { error: 'route not found' });
  } catch (error) { return json(res, error.status || 500, { error: error.message }); }
}).listen(process.env.PORT || 3002, () => console.log('API listening on http://localhost:3002'));
