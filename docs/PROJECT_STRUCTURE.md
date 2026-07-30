# Project Structure

```text
APEX/
|-- client/
|   |-- src/
|   |   |-- components/       pages, features, and shadcn UI source
|   |   |-- contexts/         client theme state
|   |   |-- hooks/            reusable React hooks
|   |   |-- lib/              frontend utilities
|   |   `-- redux/            store, reducers, and actions
|   |-- components.json       shadcn registry configuration
|   |-- index.html            Vite entry document
|   `-- vite.config.js
|-- server/
|   |-- config/               validated runtime configuration
|   |-- controllers/          HTTP handlers
|   |-- middlewares/          authentication and error handling
|   |-- models/               Mongoose schemas
|   |-- routes/               API routes
|   |-- scripts/vm/           base-image provisioning
|   |-- services/             storage, VM, preview, policy, and sockets
|   |-- test/                 Node test suite
|   |-- app.js                Express composition
|   `-- server.js             HTTP/Socket.IO startup and shutdown
|-- docs/                     maintained operational documentation
|-- scripts/                  repository setup helpers
|-- compose.yaml              local MongoDB and Ollama
|-- uploads/                  generated runtime data (not source)
`-- package.json              repository orchestration scripts
```

## Runtime Boundaries

- The Vite client communicates with the API and Socket.IO server through the same origin in development.
- Express owns authentication, project APIs, chat, AI streaming, and preview token issuance.
- Socket.IO owns project chat and SSH terminal streams.
- `vmService` owns libvirt domains and lifecycle transitions.
- `projectWorkspaceService` owns durable extraction and path containment.
- `previewGateway` proxies authorized HTTP/WebSocket traffic to private guest ports.
- MongoDB and Ollama can run through Compose; submitted projects never execute in Docker.

## Generated Data

`uploads/`, client `dist/`, dependencies, VM disks, keys, cloud-init ISOs, and test screenshots are generated artifacts. Do not treat them as source or commit them.
