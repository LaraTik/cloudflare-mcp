# Setup

## 1. Cloudflare API token

The MCP server talks to Cloudflare's API v4 with a **scoped API token** (not the global API key — don't use the global key, it bypasses all per-zone permission checks).

### Recommended: use a template

1. Go to <https://dash.cloudflare.com/profile/api-tokens>.
2. **Create Token** → **Edit zone DNS** template.
3. **Permissions** (auto-set by template):
   - `Zone:Zone:Read`
   - `Zone:DNS:Edit`
4. **Zone Resources**: `Include → All zones` (or pick specific zones — tighter is better).
5. **TTL**: optional, but set a sensible expiry. Tokens can be revoked anytime.
6. **Create** → copy the token. It's shown once.

### Custom token (tighter scope)

If you only need read access, or want to lock down to a single zone:

| Permission                | Access | Why                                   |
| ------------------------- | ------ | ------------------------------------- |
| `Zone:Zone:Read`          | Read   | List/find zones                       |
| `Zone:DNS:Edit`           | Edit   | CRUD on DNS records                   |
| `Zone:Cache Purge:Purge`  | Edit   | (optional) cache purge from MCP       |
| `Account:Account Settings:Read` | Read | (optional) account-level reads     |

| Resource type | Access         |
| ------------- | -------------- |
| Zone          | Include → Specific zone → `example.com` |

## 2. Set the token locally

### Option A: `.env` file (used by the helper scripts)

```bash
cp .env.example .env
# edit .env
CLOUDFLARE_API_TOKEN=your-token-here
```

### Option B: shell session (works for both scripts and MCP)

PowerShell:

```powershell
$env:CLOUDFLARE_API_TOKEN = "your-token-here"
```

bash / zsh:

```bash
export CLOUDFLARE_API_TOKEN="your-token-here"
```

> ⚠️ Never commit `.env`. The `.gitignore` here already excludes it.

## 3. Wire the MCP into your client

### Mavis / Claude Code

Drop the `.mcp/config.json` from this repo into any project (or symlink it). Mavis picks it up automatically on next session start. To force a reload, restart the Mavis session.

### Cursor

`Settings → Features → Model Context Protocol → Add new MCP server`:

- **Name**: `cloudflare`
- **Command**: `npx`
- **Args**: `-y @cloudflare/mcp-server-cloudflare@latest`
- **Env**: `CLOUDFLARE_API_TOKEN=<your token>`

### Claude Desktop

`%APPDATA%\Claude\claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "cloudflare": {
      "command": "npx",
      "args": ["-y", "@cloudflare/mcp-server-cloudflare@latest"],
      "env": { "CLOUDFLARE_API_TOKEN": "your-token-here" }
    }
  }
}
```

## 4. Verify

### From the CLI

```bash
npx -y @cloudflare/mcp-server-cloudflare@latest
# The server will start and wait for MCP protocol messages on stdio.
# If it complains about auth, your CLOUDFLARE_API_TOKEN isn't reaching it.
```

### From a script

```bash
npm run zone:list
# Should print your zones.
```

### From the agent

Ask Mavis: "List my Cloudflare zones." If the MCP is wired up, it'll do it.

## 5. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `403 Invalid API token` | Token wrong / revoked | Regenerate at dash.cloudflare.com → API Tokens |
| `403 Insufficient permissions` | Token scope too narrow | Add `Zone:DNS:Edit` (or whatever the op needs) |
| `npx` not found | Node not on PATH | Install Node 18+ |
| `CLOUDFLARE_API_TOKEN` empty in MCP | Env var not exported to MCP process | Set it in the same shell, or hardcode in MCP config (don't commit) |
| MCP tools not showing up | Client didn't pick up `config.json` | Restart the client / clear its MCP cache |
