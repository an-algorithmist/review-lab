# Local Setup

This is the canonical development setup. APEX runs as local Node.js processes. Docker Compose provides MongoDB and Ollama only; project execution is VM-only.

## Requirements

- Node.js 20 or newer and npm
- Docker with Compose, or separately managed MongoDB and Ollama services
- Linux, KVM, QEMU, and libvirt for terminal/preview functionality

## Install

```bash
npm install
npm run install:all
cp server/.env.example server/.env
```

Set at least these values in `server/.env`:

```env
MONGO_URI=mongodb://127.0.0.1:27017/apex
JWT_SECRET=replace-with-a-long-random-value
PREVIEW_SECRET=replace-with-a-different-long-random-value
CLIENT_URLS=http://localhost:5173
```

Do not commit `server/.env`.

## Local Infrastructure

```bash
docker compose up -d mongodb ollama
docker compose exec ollama ollama pull qwen2.5-coder:1.5b
docker compose ps
```

Health checks:

```bash
docker compose exec -T mongodb mongosh --quiet --eval "db.adminCommand('ping').ok"
curl http://127.0.0.1:11434/api/tags
```

To use Atlas instead, change `MONGO_URI`; see [`MONGODB_ATLAS.md`](MONGODB_ATLAS.md).

## VM Runtime

Follow [`VM_HOST_SETUP.md`](VM_HOST_SETUP.md) to install libvirt, grant host permissions, start the default network, and build the base image. The API and dashboards work without libvirt, but VM terminals and previews do not.

## Initialize and Run

`npm run setup` creates the storage directories. To create the first admin, set all three `SEED_ADMIN_*` values in `server/.env` before running it. Use a unique password with at least 12 characters. Existing admin credentials are never overwritten.

```bash
npm run setup
npm run dev:full
```

Or run each process separately:

```bash
npm --prefix server run dev
npm --prefix client run dev
```

- Client: `http://localhost:5173`
- API: `http://localhost:5000`
- Health: `http://localhost:5000/api/health`

## Verify

```bash
npm --prefix server test
npm --prefix client run build
npm --prefix server audit
npm --prefix client audit
```

## Troubleshooting

### MongoDB connection fails

- Confirm `MONGO_URI` uses database `apex`.
- Run `docker compose ps` and the MongoDB ping command above.
- For Atlas, verify the database user, IP access list, DNS, and TLS connectivity.

### Ollama is unavailable

- Confirm `OLLAMA_BASE_URL` and `OLLAMA_MODEL` match the running service.
- Run `docker compose exec ollama ollama list` and pull the configured model if absent.

### VM startup fails

- Run `virsh -c qemu:///system list --all` as the same user that runs APEX.
- Confirm `libvirtd` and the configured libvirt network are active.
- Confirm the base image and VM storage paths from `server/.env` are readable/writable by libvirt and APEX.

### Preview is unavailable

- Start the guest server on an allowed port and bind it to `0.0.0.0`.
- Use the IDE Preview tab; do not browse directly to the VM IP.
- For non-local deployments, configure wildcard DNS and TLS for `PREVIEW_BASE_DOMAIN`.
