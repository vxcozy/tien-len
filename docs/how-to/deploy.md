# How to Deploy the Application

This guide covers deploying the Tien Len card game application to production environments. The frontend (Next.js) deploys to Vercel, and the server (Socket.io) deploys to Railway or any Docker-compatible platform.

## Player records

Use Node 22.13 or newer for the Socket.IO server. Run one replica so queues, connected players and room timers share one process. Mount a persistent disk and set `PLAYER_DB` to a writable file on it, such as `/data/players.sqlite`. SQLite stores public records there. Without a persistent disk a deployment can erase records. The default path is `players.sqlite` in the working directory.

Keep the same private JWT secret on both services across deployments. A signed, HTTP-only browser cookie renews a guest identity for up to a year. Clearing site data, switching browsers or rotating this key starts a new guest profile. There is no cross-device recovery.

## Prerequisites

- Vercel CLI installed: `npm i -g vercel`
- Docker installed (for server deployment)
- Railway account (or alternative Docker hosting)
- Environment variables prepared

## Deploy the Frontend to Vercel

This is a Turborepo monorepo, so Vercel needs specific configuration to build only the `apps/web` package.

### 1. Create the Vercel project

Link the monorepo root to Vercel:

```bash
cd /path/to/tien-len
vercel link --yes --project tien-len
```

### 2. Configure project settings

The project must have these settings (set via Vercel dashboard or API):

- **Root Directory**: `apps/web`
- **Framework**: Next.js
- **Install Command**: `cd ../.. && pnpm install --frozen-lockfile`
- **Build Command**: `cd ../.. && pnpm turbo build --filter=web`

These settings tell Vercel to install from the monorepo root (where `pnpm-workspace.yaml` lives) and build with Turborepo filtering.

### 3. Set environment variables

Deploy the game server below first to get its public HTTPS origin. In Vercel, open the project's Environment Variables and select **Production**.

- Set `NEXT_PUBLIC_SOCKET_URL` to the public origin of the game server, such as `https://your-server.railway.app`. Omit the `/socket.io` path. Next.js includes this value in the browser bundle at build time. Rebuild after changing it.
- Set `JWT_SECRET` to the game server's private signing key (at least 32 characters). For a new installation, generate one key with `openssl rand -hex 32` and store the same value on both services. Keep an existing private key to preserve guest identities. If a key was exposed as `NEXT_PUBLIC_JWT_SECRET`, remove that variable and rotate the exposed key on both services.

### 4. Deploy

From the monorepo root:

```bash
vercel --prod --yes
```

The production URL will be `https://tien-len-<team>.vercel.app` or your custom domain.

### 5. Verify the frontend

Visit the production URL. The solo game works without a server. Multiplayer requires the Socket.io server (see below).

## Deploy the Server with Docker

### 1. Build the Docker image

The Dockerfile is located at `apps/server/Dockerfile`. From the project root:

```bash
docker build -t tienlen-server -f apps/server/Dockerfile .
```

The Dockerfile:
- Uses Node 22 slim base image
- Enables pnpm via corepack
- Installs dependencies with `pnpm install --frozen-lockfile`
- Builds the server with `pnpm --filter @tienlen/server build`
- Exposes port 3001
- Runs `node apps/server/dist/index.js`

### 2. Set environment variables

The server requires these environment variables:

- `PORT` - Server port (default: 3001)
- `JWT_SECRET` - Secret for JWT token signing (must match frontend)
- `CORS_ORIGIN` - Frontend URL for CORS (e.g., `https://your-app.vercel.app`)
- `NODE_ENV` - Set to `production`

### 3. Deploy to Railway

On the `@tienlen/server` service, keep **Root Directory** at the repository root so the build can access shared packages. Set **Config File** to `/apps/server/railway.json` for this service only. This selects `apps/server/Dockerfile`, runs a single replica and checks `/health` before sending traffic to the new deployment. Leave any separate web service on its own configuration.

1. Confirm the project, service, environment and source revision in Railway. For an existing installation, check which volume holds player data before changing the service.
2. Attach a persistent volume at `/data` for a new installation. For an existing database, use its actual mount and filename.
3. In the service variables, set `NODE_ENV=production`, `PLAYER_DB=/data/players.sqlite`, `CORS_ORIGIN=https://your-app.vercel.app` and the private `JWT_SECRET` shared with Vercel. Use the exact web origin without a trailing slash. The server listens on Railway's assigned `PORT`.
4. Deploy the reviewed source from the repository root. In Railway's Networking settings, generate or confirm the public HTTPS domain for the game server. Check `/health` before configuring and rebuilding the frontend.

#### Restoring service after a security incident

Verify workspace access, connected repositories and deployment settings before starting a suspended service. Keep the original volume intact and take a backup before opening an existing database. On startup the server automatically refunds pending entries and updates the database.

Revoke compromised access and use a fresh private signing key on both services if the old key may have been exposed. Rotation invalidates existing guest sessions. Keep secrets out of Git, browser code and deployment logs.

### 4. Alternative Docker platforms

The Docker image works with any container hosting service:

- **Render**: Deploy from GitHub with Dockerfile
- **Fly.io**: Use `flyctl launch` with the Dockerfile
- **Google Cloud Run**: Deploy with `gcloud run deploy`
- **AWS ECS**: Push image to ECR and create a task definition

Always configure the same environment variables regardless of platform.

## Verify Deployment

1. Visit `https://your-server-url/health` and check that the response includes `"status":"ok"`.
2. Open `/quick` on the deployed site in a new private window. Check that **Find players** becomes available and the gold balance loads. This verifies session creation, the authenticated connection and a reply from the game server without joining a public queue.
3. Create a private room. Join from a second device or another browser profile and start a hand. Verify each player sees their own cards.

## Troubleshooting

### WebSocket connection fails

- If `POST /api/session` returns 503 with `Multiplayer is not configured`, check the private `JWT_SECRET` in Vercel's Production environment and redeploy. The browser needs a session before it can open a socket.
- Verify `NEXT_PUBLIC_SOCKET_URL` in Vercel matches your server URL
- Ensure server `CORS_ORIGIN` includes your frontend domain
- Check server logs for connection errors

### JWT token errors

- Confirm `JWT_SECRET` matches between frontend and server
- Ensure secret is at least 32 characters
- Redeploy both services after changing secrets

### Build failures

- Verify pnpm version matches `packageManager` in package.json (9.15.0)
- Check that all workspace dependencies resolve correctly
- Review build logs for TypeScript errors
