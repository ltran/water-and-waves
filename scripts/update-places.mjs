// Writes app/places.txt: every city and town in California, Oregon and Washington, biggest first, for the location box.
// From the U.S. Census Bureau: positions from the Gazetteer, order from the population estimates. Run again about once a year.
import fs from 'node:fs';
import { inflateRawSync } from 'node:zlib';
const GAZ = 'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_place_national.zip';
const POP = 'https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/cities/totals/sub-est2024.csv';
const OUT = new URL('../app/places.txt', import.meta.url);
const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' answered ' + r.status); return Buffer.from(await r.arrayBuffer()); };
// The zip holds one text file. Its size is in the directory at the end.
const unzip = b => { const d = b.indexOf(Buffer.from('PK\x01\x02')), h = b.readUInt32LE(d + 42), at = h + 30 + b.readUInt16LE(h + 26) + b.readUInt16LE(h + 28); return inflateRawSync(b.subarray(at, at + b.readUInt32LE(d + 20))).toString('utf8'); };
const FIPS = { '06': 'CA', 41: 'OR', 53: 'WA' };
// Far islands or open water pull these middle points out to sea, so the city center is used instead.
const CENTER = { 'San Francisco,CA': [37.77, -122.42], 'Avalon,CA': [33.34, -118.33] };

const [gaz, pop] = await Promise.all([get(GAZ).then(unzip), get(POP).then(b => b.toString('latin1'))]);
const people = {};
for (const l of pop.split(/\r?\n/)) { const c = l.split(','); if (c[0] === '162' && FIPS[c[1]]) people[c[1] + c[3]] = +c.at(-1); }
const L = [];
for (const l of gaz.split(/\r?\n/)) {
  const c = l.split('|').map(x => x.trim());
  if (!Object.values(FIPS).includes(c[0])) continue;
  const n = c[4].replace(/ (city|town|CDP|village)$/, '').replace(/ \(.*\)$/, '').replace(/^San Buenaventura$/, 'Ventura'), at = CENTER[n + ',' + c[0]] || [+c[11], +c[12]];
  L.push({ st: c[0], n, la: at[0], lo: at[1], p: people[c[1]] || 0, land: +c[7] });
}
if (L.length < 2000 || L.filter(p => p.p).length < 900 || L.some(p => !(p.la > 32 && p.la < 50 && p.lo < -114 && p.lo > -125))) throw new Error('The Census files did not read as expected. Nothing was changed.');
L.sort((a, b) => b.p - a.p || b.land - a.land);
fs.writeFileSync(OUT, L.map(p => p.n + '|' + p.st[0] + Math.round(p.la * 100) + Math.round(-p.lo * 100)).join(';'));
console.log(L.length + ' places. First: ' + L.slice(0, 5).map(p => p.n).join(', '));
