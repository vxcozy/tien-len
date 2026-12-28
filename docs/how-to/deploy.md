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

The frontend needs these environment variables (set in Vercel dashboard > Project Settings > Environment Variables):

- `NEXT_PUBLIC_SOCKET_URL` - URL of your deployed server (e.g., `https://your-server.railway.app`)
- `JWT_SECRET` - Private key for the Next.js session route and game server. Generate a new value with `openssl rand -hex 32`. Remove any legacy `NEXT_PUBLIC_JWT_SECRET` from the web environment and rotate the old key before deploying.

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
- Uses Node 20 slim base image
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

#### Using Railway CLI:

```bash
railway login
railway init
railway up
```

#### Using Docker Hub:

1. Tag and push your image:
   ```bash
   docker tag tienlen-server your-dockerhub-username/tienlen-server
   docker push your-dockerhub-username/tienlen-server
   ```

2. In Railway:
   - Create a new project
   - Deploy from Docker Hub
   - Provide image name: `your-dockerhub-username/tienlen-server`

#### Configure environment variables in Railway:

1. Go to your service > Variables
2. Add all required environment variables:
   - `PORT=3001`
   - `JWT_SECRET` from the previous step
   - `CORS_ORIGIN=https://your-app.vercel.app`
   - `NODE_ENV=production`
3. Redeploy the service

### 4. Alternative Docker platforms

The Docker image works with any container hosting service:

- **Render**: Deploy from GitHub with Dockerfile
- **Fly.io**: Use `flyctl launch` with the Dockerfile
- **Google Cloud Run**: Deploy with `gcloud run deploy`
- **AWS ECS**: Push image to ECR and create a task definition

Always configure the same environment variables regardless of platform.

## Verify Deployment

1. Check server health by visiting `https://your-server-url`
2. Open frontend at `https://your-app.vercel.app`
3. Create a room and verify WebSocket connection
4. Check browser console for connection errors
5. Verify CORS_ORIGIN matches your frontend domain

## Troubleshooting

### WebSocket connection fails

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
