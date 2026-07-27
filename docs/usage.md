# Usage

Calling the Cloudflare MCP from Mavis (or any MCP client).

## What tools does the server expose?

The official `@cloudflare/mcp-server-cloudflare` server exposes a `mcp_cloudflare_*` namespace. Common ones:

| Tool | What it does |
| --- | --- |
| `mcp_cloudflare_list_zones` | List zones in the account |
| `mcp_cloudflare_get_zone` | Get zone by ID/name |
| `mcp_cloudflare_list_dns_records` | List records (filter by type/name/content) |
| `mcp_cloudflare_get_dns_record` | Get one record |
| `mcp_cloudflare_create_dns_record` | Create |
| `mcp_cloudflare_update_dns_record` | Update (partial) |
| `mcp_cloudflare_delete_dns_record` | Delete |
| `mcp_cloudflare_export_dns_records` | BIND-format dump |
| `mcp_cloudflare_import_dns_records` | BIND-format import |

Plus Workers, KV, R2, Pages, D1, Tunnels, Analytics. See <https://github.com/cloudflare/mcp-server-cloudflare#tools> for the full list.

## Example: list records

In Mavis, just ask:

> List all A records for example.com.

Mavis will call `mcp_cloudflare_list_dns_records` with `type=A` and a zone filter. It comes back with the data and renders it in chat.

## Example: add a record

> Add a CNAME `api → my-app.flycast` on example.com.

Mavis will figure out the zone, call `mcp_cloudflare_create_dns_records` with `{ type: "CNAME", name: "api.example.com", content: "my-app.flycast", proxied: true }`, and confirm the result.

## Example: bulk import

> Import the BIND records from `./dns-zone.txt` into example.com.

Mavis reads the file, calls `mcp_cloudflare_import_dns_records`, and reports the import job result.

## Falling back to direct API

If the MCP server is down, or you want full control without going through the model, use the helper scripts:

```bash
npm run zone:list
npm run dns:list -- --zone example.com
npm run dns:list -- --zone example.com --type A --name www
npm run dns:export -- --zone example.com --out example.com.zone
```

These are plain Node 18+, no build step, no deps (just `undici` for nicer fetch — actually `undici` is optional; the scripts use global `fetch` which Node 18+ has).

## When to use which

| You want to… | Use |
| --- | --- |
| Browse records interactively | Ask Mavis — MCP |
| Add one record, get confirmation | Ask Mavis — MCP |
| Bulk import 500 records | Script — `dns-import.sh` against the API directly, or ask Mavis to chunk it via MCP |
| Audit a record change in a PR | Script — `dns:list --json` piped to `jq`, diffable |
| Schedule a record change for a deploy | Script + cron, or a Worker |
