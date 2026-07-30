# APEX

APEX is a project review workspace for students and reviewers. A submitted ZIP becomes a durable browser-editable workspace that can be mounted into a dedicated KVM/libvirt VM for terminal work, securely previewed in the browser, discussed through project chat, and reviewed without moving between tools.

## Capabilities

- Student ZIP submissions with project metadata and review status
- Reviewer and student dashboards with role-based authorization
- Browser IDE backed by one durable project workspace
- One isolated VM per owner/project, with up to five terminal tabs
- Idle VM reuse and verified, retryable resource cleanup
- Authenticated HTTP and WebSocket preview gateway for common development ports
- Project-scoped real-time chat and protected attachments
- Local streaming coding assistance through Ollama

Docker is used only for local MongoDB and Ollama infrastructure. Submitted projects execute in VMs, not containers.

## Stack

- Client: Vite, React 18, Redux, Tailwind CSS 4, shadcn/ui, Monaco, Xterm.js
- Server: Node.js, Express, Socket.IO, Mongoose, JWT
- Runtime: MongoDB, Ollama, QEMU/KVM, libvirt, virtiofs, SSH
- Default AI model: `qwen2.5-coder:1.5b`

## Quick Start

Requirements: Node.js 20+, npm, Docker for local infrastructure, and a Linux host with KVM/libvirt for project execution.

```bash
npm install
npm run install:all
cp server/.env.example server/.env
docker compose up -d mongodb ollama
docker compose exec ollama ollama pull qwen2.5-coder:1.5b
```

Set a strong `JWT_SECRET` and a separate `PREVIEW_SECRET` in `server/.env`. Then prepare the VM base image:

```bash
sudo systemctl enable --now libvirtd
npm --prefix server run vm:setup
```

Start both applications:

```bash
npm run dev:full
```

- Client: `http://localhost:5173`
- API health: `http://localhost:5000/api/health`

The VM setup requires privileged host configuration. See [`docs/VM_HOST_SETUP.md`](docs/VM_HOST_SETUP.md) before starting terminal sessions.

## Runtime Defaults

- VM: 2 vCPU, 1536 MB RAM, sparse 40 GB qcow2 disk
- Capacity: 1 VM per user, 2 VMs globally
- Idle timeout: 30 minutes
- Terminal tabs: 5 per VM session
- Project ZIP: 50 MB
- IDE uploads: 25 MB per file, up to 20 files
- Chat attachments: 10 MB each, up to 5 files
- Preview ports: `5173`, `5174`, `3000`, `3001`, `4200`, `5000`, `8000`, `8080`, `8081`, `9000`

All limits are configurable in [`server/.env.example`](server/.env.example).

## Security Model

- Students can access only their own projects and VM sessions.
- VM domains, disks, SSH keys, and cloud-init files are keyed by terminal session ID.
- Libvirt ports are isolated and filtered; remote VM display is disabled.
- Project paths reject traversal and symlink escapes.
- VM cleanup retains resources unless shutdown and undefinition are verified.
- Preview access uses short-lived, single-use exchange tokens and HttpOnly scoped cookies.
- AI prompts stay local unless the configured Ollama endpoint is remote.

## Verification

```bash
npm --prefix server test
npm --prefix client run build
npm --prefix server audit
npm --prefix client audit
```

Live VM tests require a running `qemu:///system` libvirt service and the prepared base image.

## Documentation

- [`docs/LOCAL_DEVELOPMENT.md`](docs/LOCAL_DEVELOPMENT.md): local installation, configuration, and troubleshooting
- [`docs/VM_HOST_SETUP.md`](docs/VM_HOST_SETUP.md): KVM/libvirt host and base-image preparation
- [`docs/VM_PREVIEWS.md`](docs/VM_PREVIEWS.md): authenticated HTTP and WebSocket previews
- [`docs/MONGODB_ATLAS.md`](docs/MONGODB_ATLAS.md): optional MongoDB Atlas configuration
- [`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md): repository map and runtime boundaries
