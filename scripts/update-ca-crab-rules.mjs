#!/usr/bin/env node
// Pulls California's recreational crab rules from the Department of Fish and Wildlife (CDFW)
// and writes src/data/ca-crab-rules.json.   Run: node scripts/update-ca-crab-rules.mjs
//
// CDFW has no API for limits or seasons, so they come from its two published sources:
//   1. the current Ocean Sport Fishing Regulations booklet (PDF; the link is looked up each run)
//   2. the region pages, which carry this season's dates and in-season closures
// Its list of public piers and jetties does have an API (ArcGIS dataset ds3090).
// Limits and sizes must match in both sources. If they don't, or a rule can't be found, the script
// stops and leaves the old file alone rather than save a guess.
// Don't use section 29.85 in the HTML of CDFW's invertebrate page: it is an old copy, commented out.
// Needs Node 18+ and Xpdf's pdftotext (included with Git for Windows). Poppler's pdftotext lays the table out
// differently, so the script stops with "no row" there.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../src/data/ca-crab-rules.json', import.meta.url));
const REG = 'https://wildlife.ca.gov/Fishing/Ocean/Regulations/';
const GIT = 'C:\\Program Files\\Git\\mingw64\\bin\\pdftotext.exe'; // not on PATH outside Git Bash
const PDFTOTEXT = process.env.PDFTOTEXT || (fs.existsSync(GIT) ? GIT : 'pdftotext');
const URLS = {
  index: REG + 'Sport-Fishing/Invertebrate-Fishing-Regs',
  inseason: REG + 'Inseason',
  sanFrancisco: REG + 'Fishing-Map/San-Francisco',
  sfBay: REG + 'Fishing-Map/SF-Bay',
  northern: REG + 'Fishing-Map/Northern',
  mendocino: REG + 'Fishing-Map/Mendocino',
  central: REG + 'Fishing-Map/Central',
  piers: 'https://services2.arcgis.com/Uq9r85Potqm3MfRV/arcgis/rest/services/biosds3090_fmu/FeatureServer/0/query?where=1%3D1&outFields=pier,county,notes&outSR=4326&resultRecordCount=2000&f=json',
};

export async function get(url, tries = 3) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (crab-rules updater)' }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } catch (e) {
    if (tries <= 1) throw new Error(`${url}: ${e.message}`);
    await new Promise(r => setTimeout(r, 1500));
    return get(url, tries - 1);
  }
}

// Comments go first: CDFW leaves previous seasons' text commented out in the page.
const ENT = { nbsp: ' ', amp: '&', quot: '"', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', deg: '°', frac34: '¾', frac14: '¼', frac12: '½', ndash: '-', mdash: '-' };
export const text = html => html
  .replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<h[1-6][^>]*>/gi, ' §§ ').replace(/<[^>]+>/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&(\w+);/g, (m, n) => ENT[n] ?? m)
  .replace(/[’‘]/g, "'").replace(/\s+/g, ' ');

const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, 'one-quarter': .25, 'one-half': .5, 'three-quarter': .75, 'three-quarters': .75 };
export function num(s) { // "Thirty-five", "Five and three-quarter", "5¾", "10"
  s = s.trim().toLowerCase();
  const d = s.match(/^(\d+)\s*([¼½¾])?$/);
  if (d) return +d[1] + ({ '¼': .25, '½': .5, '¾': .75 }[d[2]] ?? 0);
  return s.split(/\s+and\s+|\s+/).reduce((t, w) => {
    const v = WORDS[w] ?? w.split('-').reduce((a, p) => a + (WORDS[p] ?? NaN), 0);
    return t + v;
  }, 0);
}
export function find(what, src, re) {
  const m = src.match(re);
  if (!m) throw new Error(`Could not find ${what}. The page wording may have changed.`);
  return m[1].trim();
}
function same(what, ...v) { // booklet text, booklet table, region page
  if (!v.every(x => Number.isFinite(x) && x === v[0])) throw new Error(`${what} differs between CDFW's own sources: ${v.join(' / ')}.`);
  return v[0];
}
const isoDate = s => { const d = new Date(s + ' 00:00 UTC'); if (isNaN(d)) throw new Error('Bad date: ' + s); return d.toISOString().slice(0, 10); };
const section = (t, name) => find(name + ' section', t, new RegExp(`§§ ${name} (.*?)(?= §§ |$)`));

async function booklet(indexHtml) {
  const links = [...indexHtml.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(m => [m[1].replace(/&amp;/g, "&"), text(m[2])]);
  const url = links.find(([, t]) => /\d{4} Ocean Sport Fishing Regulations/.test(t))?.[0];
  if (!url) throw new Error("Could not find the regulations booklet link.");
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (crab-rules updater)' }, signal: AbortSignal.timeout(90000) });
  const pdf = Buffer.from(await r.arrayBuffer());
  if (pdf.subarray(0, 4).toString() != '%PDF') throw new Error('The booklet link did not return a PDF.');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crab-rules-')), file = path.join(dir, 'b.pdf');
  try {
    fs.writeFileSync(file, pdf);
    const run = (...a) => execFileSync(PDFTOTEXT, ['-enc', 'UTF-8', ...a, file, '-'], { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }).replace(/[’‘]/g, "'");
    return { url, prose: run().replace(/\s+/g, ' '), table: run('-layout') };
  } catch (e) {
    throw new Error(e.code == 'ENOENT' ? 'pdftotext is missing. Install Git for Windows or the Xpdf tools, or set PDFTOTEXT to its path.' : e.message);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

async function main() {
  const raw = Object.fromEntries(await Promise.all(Object.entries(URLS).map(async ([k, u]) => [k, await get(u)])));
  const T = Object.fromEntries(Object.entries(raw).filter(([k]) => k != 'piers').map(([k, h]) => [k, text(h)]));

  const B = await booklet(raw.index), row = (name, re) => { const m = B.table.match(new RegExp(`^${name} .*`, 'm')); if (!m) throw new Error(`The booklet table has no "${name}" row.`); return num(find(name, m[0], re)); };
  const law = find('section 29.85', B.prose, /Crabs \(T14 CCR §29\.85\) (.*?)\(e\) Sand crabs/);
  const dungLaw = find('Dungeness rules', law, /\(b\) Dungeness crabs(.*?)\(c\) All crabs/);
  const rockLaw = find('rock crab rules', law, /\(c\) All crabs of the Cancer genus(.*?)\(d\) All crabs/);
  const dungPage = section(T.sanFrancisco, 'Dungeness Crab'), rockPage = section(T.sanFrancisco, 'Rock Crab');
  const COUNT = /(\d+) crabs/, INCHES = /([\d¼½¾]+) in\./;
  const LIMIT = /daily bag limit is (\S+) crab/, SIZE = /minimum size limit is ([\d¼½¾]+) inch/;
  const season = side => { const m = dungPage.match(new RegExp(`Season ${side} of the Sonoma/Mendocino county line\\*?: Open from (\\w+ \\d+, \\d{4}) through (\\w+ \\d+, \\d{4})`)); if (!m) throw new Error(`Could not find the season ${side} of Mendocino.`); return { from: isoDate(m[1]), to: isoDate(m[2]) }; };

  const piers = JSON.parse(raw.piers);
  if (!(piers.features?.length > 50)) throw new Error('The public pier list came back short.');
  if (!/may not be taken/.test(section(T.sfBay, 'Dungeness Crab'))) throw new Error('The San Francisco Bay Dungeness ban was not found.');

  // A closure is live only while the Northern page says so; its edges come from the newest in-season notice.
  const closed = section(T.northern, 'Dungeness Crab').match(/CDFW has (?:delayed|closed).*?may not be taken in this area\./);
  const edge = T.inseason.match(/closure is still in effect from (.*?) \((\d+)[°⁰] ([\d.]+)' N\.? latitude\) to (.*?) \((\d+)[°⁰] ([\d.]+)' N\.? latitude\)/);
  if (closed && !edge) throw new Error('Part of the north coast is closed, but the edges of the closure were not found.');
  const closures = closed ? [{ from: edge[1], to: edge[4], north: +(+edge[2] + edge[3] / 60).toFixed(4), south: +(+edge[5] + edge[6] / 60).toFixed(4), notice: closed[0] }] : [];
  if (closures.some(c => !(c.north > c.south))) throw new Error('The closure edges make no sense.');
  const trap = dungPage.match(/Crab traps may not be set or fished .*? until ([\d:]+ [ap]\.m\.) on (\w+ \d+, \d{4})/);

  const rules = {
    state: 'CA', fetchedAt: new Date().toISOString(),
    dungeness: {
      dailyLimit: same('Dungeness limit', num(find('Dungeness limit', dungLaw, /\(3\) Limit: ([\w-]+)\./)), row('Crab, Dungeness', COUNT), num(find('Dungeness limit', dungPage, LIMIT))),
      minInches: same('Dungeness size', num(find('Dungeness size', dungLaw, /\(5\) Minimum size: (.*?) inches/)), row('Crab, Dungeness', INCHES), num(find('Dungeness size', dungPage, SIZE))),
      measure: find('Dungeness measuring rule', dungLaw.replace(/ \d+ \d{4} OCEAN SPORT FISHING REGULATIONS.*? CRUSTACEANS/, ''), /inches (measured by .*?\(lateral spines\))/),
      seasons: { mendocinoNorth: season('north'), sonomaSouth: season('south') },
      sfBayClosed: true, closures,
    },
    rockCrab: { // yellow, brown, red and slender crab share one limit
      dailyLimit: same('Rock crab limit', num(find('rock crab limit', rockLaw, /\(2\) Limit: ([\w-]+)\./)), row('Crab, Other Cancer', COUNT), num(find('rock crab limit', rockPage, LIMIT))),
      minInches: same('Rock crab size', num(find('rock crab size', rockLaw, /\(3\) Minimum size: (.*?) inches/)), row('Crab, Other Cancer', INCHES), num(find('rock crab size', rockPage, SIZE))),
      measure: find('rock crab measuring rule', rockLaw, /inches (measured by .*?), except/),
      sizeException: /no minimum size in Fish and Game [Dd]istricts 8 and 9/.test(rockLaw) ? { where: 'Humboldt Bay (Fish and Game Districts 8 and 9)', minInches: null } : null,
      season: find('rock crab season', rockLaw, /\(1\) Open season: (.*?)\./),
    },
    otherCrabs: { dailyLimit: row('Crab, Other', COUNT) }, // everything not named above
    gear: {
      snareLoopsMax: num(find('snare loops', B.prose, /Crab loop traps may have up to ([\w-]+) loops/)),
      perPersonOnPublicPier: num(find('pier gear limit', B.prose, /or ([\w-]+) nets, traps or other appliances used to take crabs/)),
      snaresNorthOf: find('where snares are allowed', B.prose, /Crab traps, including crab loop traps, may be used north of (Point Arguello), Santa Barbara County/),
      hoopNetCheckHours: num(find('hoop net check', B.prose, /contents of the hoop net at intervals not to exceed (\w+) hours/)),
      trapsBannedUntil: trap ? { date: isoDate(trap[2]), time: trap[1] } : null,
    },
    advice: { discardGuts: /strongly recommends removing and discarding/.test(dungPage) },
    licenseFreePiers: piers.features.map(f => ({ name: f.attributes.pier.trim(), county: f.attributes.county, lat: +f.geometry.y.toFixed(4), lon: +f.geometry.x.toFixed(4), note: (f.attributes.notes || '').trim() })),
    sources: { booklet: B.url, bookletUpdated: isoDate(find('booklet date', B.prose, /LAST UPDATED (\w+ \d+, \d{4})/)), ...URLS },
  };
  const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : null;
  fs.mkdirSync(fileURLToPath(new URL('.', 'file:///' + OUT.replace(/\\/g, '/'))), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(rules, null, 2) + '\n');
  const { licenseFreePiers, sources, ...brief } = rules;
  console.log(JSON.stringify(brief, null, 2), `\n${licenseFreePiers.length} license-free piers and jetties`);
  const changed = old ? Object.keys(rules).filter(k => k != 'fetchedAt' && JSON.stringify(old[k]) != JSON.stringify(rules[k])) : null;
  console.log(!old ? 'First run: saved.' : changed.length ? 'CHANGED since last run: ' + changed.join(', ') : 'No rule changes since last run.');
}
if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) main().catch(e => { console.error('Not updated. ' + e.message); process.exit(1); });
