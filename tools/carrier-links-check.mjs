// Every carrier MyPopPro sells must have a Setup -> Carrier links entry with a client benefits page (Jesse, 11 Dec 2026).
// Run when adding a carrier:  node tools/carrier-links-check.mjs   -> prints "CARRIER LINKS OK" or names what's missing.
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../tool/index.html', import.meta.url), 'utf8');
const bases = [...new Set([...html.matchAll(/base==='([a-z0-9]+)'/g)].map(m => m[1]))];
const reg = html.slice(html.indexOf('var CARRIER_LINKS=['), html.indexOf('var CL_NOT_CARRIERS='));
const listed = [...reg.matchAll(/\{base:'([a-z0-9]+)'/g)].map(m => m[1]);
const notCarriers = (html.match(/var CL_NOT_CARRIERS=\[([^\]]*)\]/) || [, ''])[1].match(/[a-z0-9]+/g) || [];
const bad = [];
for (const b of bases) if (!listed.includes(b) && !notCarriers.includes(b)) bad.push(`carrier "${b}" has no Carrier links entry`);
const blocks = reg.split(/\n  \{base:/).slice(1);
for (const blk of blocks) { const b = blk.match(/^'([a-z0-9]+)'/)[1]; if (!/ben:\{id:'in_[a-z]+',key:'agent[A-Za-z]+'/.test(blk)) bad.push(`"${b}" has no benefits page box`); }
const ids = [...reg.matchAll(/id:'(in_[a-z]+)'/g)].map(m => m[1]);
const dup = ids.filter((x, i) => ids.indexOf(x) !== i); if (dup.length) bad.push('duplicate box ids: ' + dup.join(', '));
console.log('carriers in the tool:', bases.join(', '));
console.log('in Carrier links:', listed.join(', '), '| not carriers:', notCarriers.join(', '));
if (bad.length) { console.log('MISSING:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('CARRIER LINKS OK');
