#!/usr/bin/env node
// Export a zone's DNS records to a BIND-format file (the format Cloudflare imports).
// Usage:
//   node scripts/dns-export.mjs --zone example.com > example.com.zone
//   node scripts/dns-export.mjs --zone example.com --json > example.com.json

import { writeFileSync } from 'node:fs';
import { cf, env } from './_lib.mjs';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--zone') out.zone = argv[++i];
    else if (a === '--json') out.json = true;
    else if (a === '--out') out.out = argv[++i];
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
let zoneId = args.zone || env.CLOUDFLARE_ZONE_ID;
if (!zoneId) {
  console.error('Need --zone NAME or CLOUDFLARE_ZONE_ID.');
  process.exit(1);
}
if (!/^[a-f0-9]{32}$/i.test(zoneId)) {
  zoneId = await cf.getZoneIdByName(zoneId);
}

const r = await cf.listDnsRecords(zoneId);

if (args.json) {
  const out = JSON.stringify(r.result, null, 2);
  if (args.out) writeFileSync(args.out, out);
  else process.stdout.write(out + '\n');
  process.exit(0);
}

const lines = r.result.map((rec) => {
  const name = rec.name === rec.zone_name ? '@' : rec.name.replace(`.${rec.zone_name}`, '');
  const ttl = rec.ttl >= 1 ? rec.ttl : 1;
  const proxied = rec.proxied ? 'proxied' : 'unproxied';
  // BIND doesn't support all record types as-is. We emit the most common forms.
  if (['A', 'AAAA', 'CNAME', 'TXT', 'NS', 'PTR', 'SRV', 'CAA'].includes(rec.type)) {
    const data = rec.type === 'TXT' ? `"${rec.content.replace(/"/g, '\\"')}"` : rec.content;
    return `${name} ${ttl} IN ${rec.type} ${data} ; ${proxied}`;
  }
  if (rec.type === 'MX') {
    return `${name} ${ttl} IN MX ${rec.priority} ${rec.content} ; ${proxied}`;
  }
  return `; ${rec.type} ${name} → ${rec.content} (${proxied}) -- manual export needed`;
});

const out = `; Zone export for ${r.result[0]?.zone_name ?? zoneId}\n` +
  `; Generated: ${new Date().toISOString()}\n` +
  `; Records: ${r.result.length}\n\n` +
  lines.join('\n') + '\n';

if (args.out) writeFileSync(args.out, out);
else process.stdout.write(out);
