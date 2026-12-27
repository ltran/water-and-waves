// Crab Times server: live forecasts, daily rule updates, and the app itself. No packages needed.
//   npm start        this computer only, http://localhost:4173
//   npm run phone    also reachable from phones on the same Wi-Fi
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { page, rules } from './page.mjs';

const PORT = +process.env.PORT || 4173, HOST = process.argv.includes('--phone') ? '0.0.0.0' : '127.0.0.1';
const dir = fileURLToPath(new URL('.', import.meta.url)), CACHE = path.join(dir, '.cache'), FC = path.join(CACHE, 'forecast.json');
const FRESH = 30 * 60e3, DAY = 864e5, HOUR = 36e5, log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);
fs.mkdirSync(CACHE, { recursive: true });
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
const loadAll = new Function(fs.readFileSync(path.join(dir, 'forecast.js'), 'utf8') + ';return loadAll')();

let fc = null, busy = null, failedAt = 0;
try { fc = JSON.parse(fs.readFileSync(FC, 'utf8')); } catch {}
fc ??= { fetchedAt: 0, data: JSON.parse(fs.readFileSync(path.join(dir, 'saved-forecast.json'), 'utf8')) };
const stale = () => Date.now() - fc.fetchedAt > FRESH || fc.data.from != today();
const refresh = () => busy ??= loadAll(today()).then(data => { fc = { fetchedAt: Date.now(), data }; fs.writeFileSync(FC, JSON.stringify(fc)); log('Forecast updated'); })
  .catch(e => { failedAt = Date.now(); log('Forecast update failed, keeping the last one:', e.message); }).finally(() => { busy = null; });
async function forecast() { if (stale() && Date.now() - failedAt > 60e3) await refresh(); return fc; }

// Rules: check hourly, update once a day. A script that fails leaves the old rules in place.
const run = f => new Promise(done => execFile(process.execPath, [path.join(dir, '../scripts', f)], { timeout: 180e3 }, (e, out, err) => { log(f, e ? 'FAILED: ' + (err || e.message).trim() : 'ok'); done(!e); }));
async function updateRules() {
  const r = rules(), old = x => Date.now() - Date.parse(x.fetchedAt) > DAY;
  await Promise.all([old(r.ca) && run('update-ca-crab-rules.mjs'), old(r.ow) && run('update-or-wa-crab-rules.mjs')]);
}

const SW = `const C='crab-1';self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.add('/')).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin)return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(u.pathname,k)))}return r}).catch(async()=>(await caches.match(u.pathname))||Response.error()))});`;
const MAN = JSON.stringify({ name: 'Crab Times', short_name: 'Crab Times', start_url: '/', display: 'standalone', background_color: '#0a4a52', theme_color: '#0a4a52', icons: [180, 512].map(s => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })) });

http.createServer(async (q, r) => {
  const send = (type, body, code = 200) => { r.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' }); r.end(q.method == 'HEAD' ? undefined : body); };
  try {
    if (q.method != 'GET' && q.method != 'HEAD') return send('text/plain', 'Method not allowed', 405);
    const p = q.url.split('?')[0];
    if (p == '/') return send('text/html; charset=utf-8', page({ app: true, forecast: fc.data }));
    if (p == '/api/forecast') return send('application/json', JSON.stringify(await forecast()));
    if (p == '/api/rules') r.setHeader('Access-Control-Allow-Origin', '*'); // public data, read by the iPhone app
    if (p == '/api/rules') return send('application/json', JSON.stringify(rules()));
    if (p == '/manifest.json') return send('application/manifest+json', MAN);
    if (p == '/sw.js') return send('text/javascript', SW);
    if (p == '/icon-180.png' || p == '/icon-512.png') return send('image/png', fs.readFileSync(path.join(dir, p.slice(1))));
    send('text/plain', 'Not found', 404);
  } catch (e) { log('Error', q.url, e); if (!r.headersSent) send('text/plain', 'Something went wrong', 500); }
}).on('error', e => { console.error(e.code == 'EADDRINUSE' ? `Port ${PORT} is in use. Crab Times may already be running at http://localhost:${PORT}` : e.message); process.exit(1); })
  .listen(PORT, HOST, () => {
    log(`Crab Times is running at http://localhost:${PORT}`);
    if (HOST == '0.0.0.0') for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family == 'IPv4' && !a.internal) log(`On your phone, same Wi-Fi: http://${a.address}:${PORT}`);
    refresh(); updateRules(); setInterval(updateRules, HOUR); setInterval(() => stale() && refresh(), FRESH);
  });
