#!/usr/bin/env node
// Reads Oregon and Washington (coast) crab limits from each state's own page and writes
// src/data/or-wa-crab-rules.json. If any rule can't be found it stops and keeps the old file.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { get, text, num, find } from './update-ca-crab-rules.mjs';

const OUT = fileURLToPath(new URL('../src/data/or-wa-crab-rules.json', import.meta.url));
const URLS = {
  oregon: 'https://myodfw.com/node/698',
  oregonStatus: 'https://myodfw.com/recreation-report/crabbing-clamming-report',
  washington: 'https://wdfw.wa.gov/fishing/shellfishing-regulations/crab/coastal',
  washingtonGreen: 'https://wdfw.wa.gov/species-habitats/invasive/carcinus-maenas',
};
const FR = { '1/4': '¼', '1/2': '½', '3/4': '¾' };
const inches = s => num(s.replace(/ (\d\/\d)$/, (_, f) => FR[f]).replace(/^(\d+)\.75$/, '$1¾').replace(/^(\d+)\.5$/, '$1½'));

try {
  const T = Object.fromEntries(await Promise.all(Object.entries(URLS).map(async ([k, u]) => [k, text(await get(u))])));
  const O = T.oregon, W = T.washington;
  if (!/illegal to possess a live European green crab/.test(T.washingtonGreen)) throw new Error('Washington green crab rule was not found.');
  const status = find('Oregon crab status', T.oregonStatus, /Crab ?: (Check ODA .*?) Recreational crab harvest/);
  const rules = {
    fetchedAt: new Date().toISOString(),
    OR: {
      dungeness: { dailyLimit: num(find('Oregon Dungeness limit', O, /Dungeness crab (\d+), males only/)), minInches: inches(find('Oregon Dungeness size', O, /(\d+(?: \d\/\d)?) inches minimum size for Dungeness/)), malesOnly: true },
      redRock: { dailyLimit: num(find('Oregon red rock limit', O, /Red rock crab (\d+) of any size or sex/)) },
      green: { dailyLimit: num(find('Oregon green crab limit', O, /European green crab (\d+) of any size or sex/)) },
      oceanClosed: find('Oregon ocean closure', O, /Ocean waters are closed for crab (.*?)\. \*/),
      crabOpen: /OPEN coastwide/.test(status) && !/CLOSED/.test(status), status,
    },
    WA: {
      dungeness: { dailyLimit: num(find('Washington Dungeness limit', W, /Dungeness crab on the coast is (\w+) male hard-shelled/)), minInches: inches(find('Washington Dungeness size', W, /Dungeness crab on the coast is .*?minimum size of ([\d.]+) inches/)), malesOnly: true },
      redRock: { dailyLimit: num(find('Washington red rock limit', W, /red rock crab is (\w+) male or female/)), minInches: inches(find('Washington red rock size', W, /red rock crab is .*?minimum size of ([\d.]+) inches/)) },
      green: { possession: 'illegal alive' },
    },
    sources: URLS,
  };
  for (const v of [rules.OR.dungeness.dailyLimit, rules.OR.dungeness.minInches, rules.OR.redRock.dailyLimit, rules.OR.green.dailyLimit, ...Object.values(rules.WA.dungeness).slice(0, 2), ...Object.values(rules.WA.redRock)]) if (!(v > 0)) throw new Error('A limit did not read as a number.');
  fs.writeFileSync(OUT, JSON.stringify(rules, null, 2) + '\n');
  console.log(JSON.stringify({ OR: rules.OR, WA: rules.WA }, null, 1));
} catch (e) { console.error('Not updated. ' + e.message); process.exit(1); }
