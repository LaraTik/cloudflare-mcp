#!/usr/bin/env node
// List all zones in the account.
// Usage: node scripts/zone-list.mjs [--name example.com] [--json]

import { cf } from './_lib.mjs';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--name') out.name = argv[++i];
    else if (a === '--json') out.json = true;
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const r = await cf.listZones(args.name);
const zones = r.result;

if (args.json) {
  console.log(JSON.stringify(zones, null, 2));
  process.exit(0);
}

const fmt = (s, n) => String(s ?? '').padEnd(n);
console.log(`${fmt('NAME', 32)}${fmt('STATUS', 12)}${fmt('TYPE', 10)}${fmt('NAME SERVERS', 40)}ID`);
console.log('-'.repeat(120));
for (const z of zones) {
  console.log(
    `${fmt(z.name, 32)}${fmt(z.status, 12)}${fmt(z.type, 10)}${fmt(
      (z.name_servers || []).join(', '),
      40,
    )}${z.id}`,
  );
}
console.log(`\n${zones.length} zone(s).`);
