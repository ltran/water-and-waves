// Puts the template, data and rules together into one HTML page.
import fs from 'node:fs';
const F = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8').replaceAll('\r\n', '\n'); // Windows checkouts can change line endings
const js = o => JSON.stringify(o).replace(/</g, '\\u003c');
export const rules = () => ({ ca: JSON.parse(F('../src/data/ca-crab-rules.json')), ow: JSON.parse(F('../src/data/or-wa-crab-rules.json')) });
export function page({ app = false, forecast, native = '', rulesUrl = '', privacyUrl = '', web = false }) {
  const { ca, ow } = rules(), { licenseFreePiers, sources, ...slim } = ca;
  let h = F('app.html');
  const put = (a, b) => { if (h.split(a).length != 2) throw new Error('Template marker missing: ' + a); h = h.replace(a, () => b); };
  // Mark California piers and jetties on the state's license-free list.
  h = h.replace(/\{id:'(\w+)',n:[^\n]*?s:'CA',type:'(pier|jetty)',lat:([\d.]+),lon:(-[\d.]+),/g, (m, id, t, a, o) =>
  {
    const L = licenseFreePiers.map(p => [Math.hypot((p.lat - a) * 111, (p.lon - o) * 88), p]).sort((x, y) => x[0] - y[0]);
    // The state also marks piers that are closed. A spot's own closed text, further along its line, wins.
    return m + (L[0][0] < 1.2 ? 'free:1,' : '') + (L[0][0] < .3 && /closed/i.test(L[0][1].name) ? "closed:'The state lists this pier as closed.'," : '');
  });
  put('/*CARULES*/', js(slim)); put('/*OWRULES*/', js(ow)); put('/*APP*/false', String(app));
  put('/*LOADER*/', app && !native && !web ? '' : F('forecast.js')); put('/*SAVED*/', js(forecast)); put('/*LAND*/', F('coastline.txt')); put('/*ZIPS*/', F('zips.txt')); put('/*PLACES*/', F('places.txt'));
  put('/*CRABART*/', F('crab-art.js')); put('/*PHOTOS*/', F('photos.json')); put('/*APPHEAD*/', '');
  put("/*RULESURL*/''", js(rulesUrl)); put("/*PRIVACYURL*/''", js(privacyUrl));
  if (native || web) // system font: nothing is fetched from Google
    put('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap">\n', '');
  if (native) {
    put('<title>Crab times prototypes</title>', '<title>Crab Times</title>');
    put('content="width=device-width,initial-scale=1"', 'content="width=device-width,initial-scale=1,viewport-fit=cover"');
    put('</head><body>', '</head><body class="app">');
    h = h.replace('<script>', () => '<script>' + native.replace(/<\/script/gi, '<\\/script') + '</script>\n<script>');
  } else if (app) {
    put('<title>Crab times prototypes</title>', '<title>Crab Times</title>\n<link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="icon-180.png?v=2"><link rel="icon" href="icon-180.png?v=2">\n<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Crab Times"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="theme-color" content="#0b4a7d">');
    put('content="width=device-width,initial-scale=1"', 'content="width=device-width,initial-scale=1,viewport-fit=cover"');
    put('</head><body>', '</head><body class="app">');
  }
  return h;
}
