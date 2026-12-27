// Builds the web files into www/ and applies app.config.json to the Xcode project.
//   node app/ios.mjs             build
//   node app/ios.mjs --release   build, and stop if anything the App Store needs is missing
import fs from 'node:fs';
import { buildSync } from 'esbuild';
import { page } from './page.mjs';
const at = f => new URL('../' + f, import.meta.url), read = f => fs.readFileSync(at(f), 'utf8'), write = (f, s) => fs.writeFileSync(at(f), s);
const cfg = JSON.parse(read('app.config.json')), site = cfg.siteUrl.replace(/\/$/, '');

const missing = [];
if (!/^https:\/\//.test(site)) missing.push('siteUrl: the https address of the site/ pages. Without it, crab limits never update and there is no privacy policy.');
if (!/@/.test(cfg.supportEmail)) missing.push('supportEmail: shown on the support page, so use one you are happy to make public.');
if (!/^[A-Za-z][\w-]*(\.[\w-]+)+$/.test(cfg.bundleId)) missing.push('bundleId: looks like com.company.app');
if (missing.length) console.log('Still to fill in, in app.config.json:\n- ' + missing.join('\n- '));
if (missing.length && process.argv.includes('--release')) process.exit(1);

const native = buildSync({ entryPoints: [new URL('native.js', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')], bundle: true, minify: true, write: false, format: 'iife', target: 'safari16' }).outputFiles[0].text;
fs.mkdirSync(at('www'), { recursive: true });
write('www/index.html', page({ app: true, native, forecast: JSON.parse(read('app/saved-forecast.json')), rulesUrl: site && site + '/rules.json', privacyUrl: site && site + '/privacy.html' }));

const cap = JSON.parse(read('capacitor.config.json')); cap.appId = cfg.bundleId; cap.appName = cfg.name;
write('capacitor.config.json', JSON.stringify(cap, null, 2) + '\n');
const pbx = 'ios/App/App.xcodeproj/project.pbxproj';
write(pbx, read(pbx).replace(/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${cfg.bundleId};`).replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${cfg.version};`));
write('ios/App/App/Info.plist', read('ios/App/App/Info.plist').replace(/(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*/, (_, a) => a + cfg.name));
console.log(`Built www/ for ${cfg.name} ${cfg.version} (${cfg.bundleId})`);
