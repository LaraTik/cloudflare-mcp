#!/usr/bin/env node
// List DNS records for a zone.
// Usage:
//   node scripts/dns-list.mjs
//   node scripts/dns-list.mjs --zone example.com
//   node scripts/dns-list.mjs --zone ZONE_ID --type A --name www
//   CLOUDFLARE_ZONE_ID=xxx node scripts/dns-list.mjs

import { cf, env } from './_lib.mjs';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--zone') out.zone = argv[++i];
    else if (a === '--type') out.type = argv[++i];
    else if (a === '--name') out.name = argv[++i];
    else if (a === '--content') out.content = argv[++i];
    else if (a === '--json') out.json = true;
    else if (a === '--help' || a === '-h') {
      console.log(
        'Usage: node scripts/dns-list.mjs [--zone NAME|ID] [--type A] [--name www] [--content 1.2.3.4] [--json]',
      );
      process.exit(0);
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));

let zoneId = args.zone || env.CLOUDFLARE_ZONE_ID;
if (zoneId && !/^[a-f0-9]{32}$/i.test(zoneId)) {
  zoneId = await cf.getZoneIdByName(zoneId);
}
if (!zoneId) {
  console.error('No zone specified. Use --zone NAME or set CLOUDFLARE_ZONE_ID.');
  process.exit(1);
}

const filter = { type: args.type, name: args.name, content: args.content };
Object.keys(filter).forEach((k) => filter[k] === undefined && delete filter[k]);

const r = await cf.listDnsRecords(zoneId, filter);
const records = r.result;

if (args.json) {
  console.log(JSON.stringify(records, null, 2));
  process.exit(0);
}

const fmt = (s, n) => String(s ?? '').padEnd(n);
console.log(`${fmt('TYPE', 6)}${fmt('NAME', 36)}${fmt('CONTENT', 42)}TTL  PROXIED  ID`);
console.log('-'.repeat(110));
for (const r of records) {
  console.log(
    `${fmt(r.type, 6)}${fmt(r.name, 36)}${fmt(r.content, 42)}${fmt(r.ttl, 5)}${fmt(
      r.proxied === true ? 'yes' : r.proxied === false ? 'no' : '-',
      9,
    )}${r.id}`,
  );
}
console.log(`\n${records.length} record(s).`);
