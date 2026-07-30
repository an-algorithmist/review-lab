# VM Live Preview

The IDE Preview tab reaches development servers through APEX's authenticated HTTP/WebSocket gateway. It never exposes a guest port directly on the host.

## Start a Guest Server

The server must listen on `0.0.0.0` and one configured `PREVIEW_PORTS` value.

```bash
# Vite
npm run dev -- --host 0.0.0.0 --port 5173

# Static files
python3 -m http.server 8000 --bind 0.0.0.0

# Django
python manage.py runserver 0.0.0.0:8000

# Angular
ng serve --host 0.0.0.0 --port 4200
```

Express example:

```javascript
app.listen(3000, '0.0.0.0');
```

The default allow-list is `5173,5174,3000,3001,4200,5000,8000,8080,8081,9000`.

## Access Flow

1. The browser requests preview access with its normal API bearer token.
2. The API verifies session ownership, VM state, project existence, and the port allow-list.
3. It returns a preview hostname with a single-use token valid for 60 seconds.
4. The preview host exchanges that token for an HttpOnly cookie and redirects to a clean URL.
5. HTTP and WebSocket traffic is proxied to the session's private VM IP.

The IDE performs this flow automatically. Do not copy VM IPs or create host port forwards.

## Local Hostnames

Local previews use hosts such as:

```text
<session-id>-5173.localhost:5000
```

Modern browsers resolve `*.localhost` to loopback. For deployed environments:

- Set `PREVIEW_BASE_DOMAIN` to a dedicated preview domain.
- Configure wildcard DNS, such as `*.preview.example.com`.
- Terminate wildcard TLS at the reverse proxy.
- Set `PREVIEW_PROTOCOL=https` and `PREVIEW_PUBLIC_PORT=443`.
- Preserve the original `Host` header and support WebSocket upgrades.

## Troubleshooting

Inside the VM:

```bash
ss -tulpn | grep :5173
curl http://127.0.0.1:5173
```

Common failures:

- `401`: preview token/cookie expired, ownership changed, or session ended; refresh the Preview tab.
- `502`: no service is listening on the selected guest port.
- Blank page: the guest server is bound to `127.0.0.1`; restart it on `0.0.0.0`.
- HMR disconnected: ensure the reverse proxy supports WebSocket upgrades and the guest framework uses the current host.
