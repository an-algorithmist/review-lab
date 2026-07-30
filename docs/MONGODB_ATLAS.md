# MongoDB Atlas

Use Atlas when MongoDB should not run through local Compose.

## Create Access

1. Create an Atlas project and cluster.
2. Create a database user with a unique strong password.
3. Add the APEX host IP to the Network Access list. Avoid `0.0.0.0/0` outside temporary diagnosis.
4. Copy the Node.js connection string.

Set the database name to `apex`:

```env
MONGO_URI=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/apex?retryWrites=true&w=majority
```

Percent-encode reserved characters in the username or password.

## Verify

```bash
node server/scripts/test-connection.js
npm --prefix server run dev
```

Then open `http://localhost:5000/api/health`; the database field should report `ready`.

## Troubleshooting

- `querySrv ENOTFOUND`: verify DNS and the exact `mongodb+srv` hostname.
- Authentication failure: verify the Atlas database user, password encoding, and auth source.
- Server selection timeout: verify the IP access list and outbound network policy.
- TLS errors: update Node.js and the host CA certificates.

Atlas replaces only MongoDB. Ollama and the KVM/libvirt VM runtime still require their own configuration.
