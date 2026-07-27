# Cloudflare API v4 cheatsheet

Just the DNS surface. Base: `https://api.cloudflare.com/client/v4`. Auth: `Authorization: Bearer <API_TOKEN>`, `Content-Type: application/json`.

## Zones

| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/zones` | List zones. `?name=example.com` to filter. |
| `GET` | `/zones/:zone_id` | Get one zone. |
| `POST` | `/zones` | Add a new zone. `{ "name": "example.com", "account": { "id": "..." }, "type": "full" }` |
| `PATCH` | `/zones/:zone_id` | Update (vanity nameservers, etc.). |
| `DELETE` | `/zones/:zone_id` | Remove zone. |

## DNS records

| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/zones/:zone_id/dns_records` | List. `?type=A&name=www.example.com&content=1.2.3.4` |
| `GET` | `/zones/:zone_id/dns_records/:id` | Get one. |
| `POST` | `/zones/:zone_id/dns_records` | Create. |
| `PATCH` | `/zones/:zone_id/dns_records/:id` | Update. |
| `PUT` | `/zones/:zone_id/dns_records/:id` | Replace. |
| `DELETE` | `/zones/:zone_id/dns_records/:id` | Delete. |
| `GET` | `/zones/:zone_id/dns_records/export` | BIND-format dump. |
| `POST` | `/zones/:zone_id/dns_records/import` | BIND-format import. |

## Create / update body shape

```json
{
  "type": "A",
  "name": "www.example.com",
  "content": "203.0.113.10",
  "ttl": 1,
  "proxied": true,
  "comment": "Frontend LB"
}
```

`ttl: 1` means "automatic" (Cloudflare picks 60 or 300 based on proxied). `proxied: true` only works for `A`, `AAAA`, `CNAME`.

### MX

```json
{
  "type": "MX",
  "name": "example.com",
  "content": "mail.example.com",
  "priority": 10
}
```

### TXT (SPF / DKIM / verification)

```json
{
  "type": "TXT",
  "name": "example.com",
  "content": "v=spf1 include:_spf.google.com -all"
}
```

### CAA

```json
{
  "type": "CAA",
  "name": "example.com",
  "data": { "flags": 0, "tag": "issue", "value": "letsencrypt.org" }
}
```

### SRV

```json
{
  "type": "SRV",
  "name": "_sip._tcp.example.com",
  "data": {
    "priority": 10,
    "weight": 60,
    "port": 5060,
    "target": "sip.example.com"
  }
}
```

## Common gotchas

- **Proxied records**: only A/AAAA/CNAME. Other types (TXT, MX, NS) ignore `proxied`.
- **`name` must be FQDN**: `api.example.com`, not just `api`.
- **APEX records**: `name` is the zone name itself, e.g. `example.com`.
- **Pagination**: list endpoints use `?page=1&per_page=100` (max 100 per page).
- **Wildcard**: `name: "*.example.com"` is supported.
- **TTL 1 = "auto"**: don't pass `0`, use `1` and let Cloudflare pick.
- **Import is async**: POST `/dns_records/import` returns a job; poll it.

## Rate limits

- 1,200 requests / 5 min per user. Reads are cheap; writes count.
- Back off on HTTP 429 (`Retry-After` header).

## Error shape

```json
{
  "success": false,
  "errors": [{ "code": 1004, "message": "DNS Validation Error" }],
  "messages": [],
  "result": null
}
```

`code` is your best friend. Common ones:

| Code | Meaning |
| --- | --- |
| 1000 | General API error |
| 1004 | DNS validation (malformed record) |
| 7000 | Invalid token |
| 7003 | Insufficient permissions |
| 81044 | Record already exists |
| 81045 | Record not found |
| 81053 | Rate limited |
