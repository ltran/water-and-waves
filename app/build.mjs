// Writes the single-file version: node app/build.mjs
import fs from 'node:fs';
import { page } from './page.mjs';
const at = f => new URL(f, import.meta.url);
fs.writeFileSync(at('../prototype/crab-times-v2.html'), page({ forecast: JSON.parse(fs.readFileSync(at('saved-forecast.json'), 'utf8')) }));
