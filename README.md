# LaraTik / cloudflare-mcp

The LaraTik standard for giving agents (Mavis, Claude Code, Cursor, etc.) direct, scoped access to Cloudflare — DNS, Workers, KV, R2, Pages, D1, Tunnels — through the official Cloudflare MCP server.

## What's in here

```
cloudflare-mcp/
├── .mcp/
│   └── config.json          # The MCP server wiring (drop this into any repo)
├── scripts/                 # Plain-Node helper scripts for direct API use
├── docs/                    # Setup guide, API cheatsheet, usage notes
├── .env.example             # Template for secrets
├── package.json             # npm scripts for the common ops
├── LICENSE                  # MIT
└── README.md                # You are here
```

## Quick start

### 1. Get a Cloudflare API token

1. Go to <https://dash.cloudflare.com/profile/api-tokens>.
2. Click **Create Token** → **Edit zone DNS** template (or "Create Custom Token" for tighter scope).
3. Minimum scopes:
   - `Zone:Zone:Read` — list zones
   - `Zone:DNS:Edit` — manage records
4. Set **Zone Resources** to `Include → All zones` (or a specific zone).
5. Copy the token. It's shown once.

### 2. Configure the token locally

```bash
cp .env.example .env
# then edit .env and paste your token
```

On Windows PowerShell (no dotenv loader by default), just set the env var in your session:

```powershell
$env:CLOUDFLARE_API_TOKEN = "<paste token here>"
```

### 3. Wire up the MCP server

If you're using **Mavis / Claude Code / Cursor / any MCP-compatible client**, point it at this repo's `.mcp/config.json`. The MCP client will spawn the server on demand.

Test the server directly:

```bash
npx -y @cloudflare/mcp-server-cloudflare@latest
```

### 4. Try a quick DNS list

```bash
npm run dns:list -- --zone example.com
```

## Use in another repo

The whole point of this repo is the `.mcp/config.json`. To use Cloudflare tools in any other project, either:

- **Copy** `.mcp/config.json` into the other repo.
- **Symlink** it: `mklink /D .mcp ..\cloudflare-mcp\.mcp` (Windows) / `ln -s ../cloudflare-mcp/.mcp .mcp` (Unix).
- **Reference** it directly from your MCP client config.

## Available Cloudflare MCP tools

The official server exposes (non-exhaustive):

- `mcp_cloudflare_list_zones` — list zones in account
- `mcp_cloudflare_get_zone` — get zone by ID or name
- `mcp_cloudflare_list_dns_records` — list records (filter by type, name, content)
- `mcp_cloudflare_get_dns_record`
- `mcp_cloudflare_create_dns_record`
- `mcp_cloudflare_update_dns_record`
- `mcp_cloudflare_delete_dns_record`
- `mcp_cloudflare_export_dns_records` — BIND-format dump
- `mcp_cloudflare_import_dns_records` — BIND-format import
- ...and Workers / KV / R2 / Pages / D1 / Tunnels / Analytics tools.

See the full list: <https://github.com/cloudflare/mcp-server-cloudflare#tools>.

## Docs

- [`docs/setup.md`](./docs/setup.md) — detailed setup, token scopes, environment
- [`docs/api-cheatsheet.md`](./docs/api-cheatsheet.md) — raw API v4 endpoints
- [`docs/usage.md`](./docs/usage.md) — calling the MCP server from Mavis

## License

MIT — see [LICENSE](./LICENSE).
