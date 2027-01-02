// Writes site-dist/: the web app, rules.json, and the privacy and support pages the App Store asks for.
import fs from 'node:fs';
import { page as appPage, rules } from './page.mjs';
import { SW, MAN } from './pwa.mjs';
const at = f => new URL('../' + f, import.meta.url), cfg = JSON.parse(fs.readFileSync(at('app.config.json'), 'utf8'));
const mail = cfg.supportEmail ? `<a href="mailto:${cfg.supportEmail}">${cfg.supportEmail}</a>` : 'the address on the App Store page';
const page = (t, b) => `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t} | ${cfg.name}</title><style>:root{color-scheme:light dark}body{font:17px/1.6 -apple-system,system-ui,sans-serif;max-width:640px;margin:0 auto;padding:32px 20px}h1{line-height:1.15}</style><h1>${t}</h1>${b}</html>`;
fs.mkdirSync(at('site-dist'), { recursive: true });
fs.writeFileSync(at('site-dist/rules.json'), JSON.stringify(rules()));
fs.writeFileSync(at('site-dist/privacy.html'), page('Privacy policy', `<p>Updated January 1, 2027.</p>
<p>${cfg.name} has no accounts, ads, analytics or tracking. We do not collect any personal information.</p>
<h2>What stays on your phone</h2><p>If you allow it, the app uses your location to find spots near you. It keeps only a rounded position, to about half a mile, on your device and never sends it anywhere. Your city or ZIP code, crab choice, pinned spots and saved trips are stored on your device too. They may be part of your own iPhone backup. Deleting the app deletes them. Trip reminders are scheduled by your phone and never leave it. In the web version, they stay in your browser until you clear this site's data.</p>
<h2>What the app downloads</h2><p>The app gets forecasts from NOAA, the National Weather Service and Open-Meteo, and crab rules from our website, which GitHub hosts. These requests ask only about the app's own fishing spots, not your city, ZIP code or location. Like any website, those services can see your internet address when your phone connects, and their own policies apply.</p>
<h2>If you search for an address</h2><p>City names and ZIP codes are looked up on your phone. If you type an address and tap Search, what you typed goes to <a href="https://photon.komoot.io/">Photon</a>, a free map search run by komoot, to find where it is. The app then keeps only the city name and a position rounded to about half a mile, not the address.</p>
<h2>Questions</h2><p>Contact ${mail}.</p>`));
fs.writeFileSync(at('site-dist/support.html'), page('Support', `<p>Questions, a wrong crab limit, or a spot that has closed? Contact ${mail}.</p><p>Always check your state's own page before you keep a crab: <a href="https://wildlife.ca.gov/Fishing/Ocean">California</a>, <a href="https://myodfw.com/crabbing-clamming">Oregon</a>, <a href="https://wdfw.wa.gov/fishing/shellfishing-regulations/crab/coastal">Washington</a>.</p><p><a href="privacy.html">Privacy policy</a></p>`));
// The web app fetches live forecasts itself. This one only shows while the first load runs.
let forecast = JSON.parse(fs.readFileSync(at('app/saved-forecast.json'), 'utf8')), live = Date.parse(forecast.from + 'T08:00Z');
try {
  const loadAll = new Function(fs.readFileSync(at('app/forecast.js'), 'utf8') + ';return loadAll')();
  forecast = await loadAll(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date())); live = Date.now();
} catch (e) { // a service is down: keep the copy already on the website
  const old = await fetch(cfg.siteUrl.replace(/\/$/, '') + '/forecast.json').then(r => r.ok ? r.json() : null).catch(() => null);
  const whole = d => ['tides', 'curr', 'sea', 'air'].every(k => d?.[k] && Object.keys(forecast[k]).every(i => d[k][i])); // the old copy may not know newly added spots
  if (whole(old?.data) && old.fetchedAt > live) { forecast = old.data; live = old.fetchedAt; }
  console.log(`Using the last good forecast, from ${forecast.from}: ${e.message}`);
}
fs.writeFileSync(at('site-dist/index.html'), appPage({ app: true, web: true, forecast, rulesUrl: 'rules.json', privacyUrl: 'privacy.html' }));
// Phones use this copy when they can't reach the forecast services themselves.
fs.writeFileSync(at('site-dist/forecast.json'), JSON.stringify({ fetchedAt: live, data: forecast }));
fs.writeFileSync(at('site-dist/sw.js'), SW);
fs.writeFileSync(at('site-dist/manifest.json'), MAN);
for (const i of ['icon-180.png', 'icon-512.png']) fs.copyFileSync(at('app/' + i), at('site-dist/' + i));
console.log('Built site-dist/');
