// Shared Cloudflare API helpers. Pure Node, zero deps.
// Usage:  import { cf } from './_lib.mjs'; await cf('/zones');

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const API = 'https://api.cloudflare.com/client/v4';

function loadEnvFile(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[m[1]] = v;
  }
  return out;
}

const fileEnv = loadEnvFile(resolve(process.cwd(), '.env'));

export const env = {
  CLOUDFLARE_API_TOKEN:
    process.env.CLOUDFLARE_API_TOKEN || fileEnv.CLOUDFLARE_API_TOKEN || '',
  CLOUDFLARE_ACCOUNT_ID:
    process.env.CLOUDFLARE_ACCOUNT_ID || fileEnv.CLOUDFLARE_ACCOUNT_ID || '',
  CLOUDFLARE_ZONE_ID:
    process.env.CLOUDFLARE_ZONE_ID || fileEnv.CLOUDFLARE_ZONE_ID || '',
};

if (!env.CLOUDFLARE_API_TOKEN) {
  console.error('Missing CLOUDFLARE_API_TOKEN. Set it in .env or your shell.');
  process.exit(1);
}

async function request(pathname, { method = 'GET', query, body } = {}) {
  const url = new URL(API + pathname);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
  }
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const errs = (json.errors || []).map((e) => `${e.code}: ${e.message}`).join('; ');
    throw new Error(`Cloudflare ${method} ${pathname} → ${res.status} ${errs || res.statusText}`);
  }
  return json;
}

export const cf = {
  raw: request,
  get: (p, opts) => request(p, { ...opts, method: 'GET' }),
  post: (p, body, opts) => request(p, { ...opts, method: 'POST', body }),
  put: (p, body, opts) => request(p, { ...opts, method: 'PUT', body }),
  patch: (p, body, opts) => request(p, { ...opts, method: 'PATCH', body }),
  delete: (p, opts) => request(p, { ...opts, method: 'DELETE' }),

  // High-level conveniences
  async listZones(name) {
    const params = { per_page: 50 };
    if (name) params.name = name;
    return request('/zones', { query: params });
  },
  async getZoneIdByName(name) {
    const r = await this.listZones(name);
    const z = r.result.find((x) => x.name === name);
    if (!z) throw new Error(`Zone not found: ${name}`);
    return z.id;
  },
  async listDnsRecords(zoneId, filter = {}) {
    return request(`/zones/${zoneId}/dns_records`, { query: { per_page: 100, ...filter } });
  },
};
