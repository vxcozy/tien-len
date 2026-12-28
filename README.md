# Tien Len

A full-stack Vietnamese card game (Tiến Lên) built for the web. Play Solo against AI, invite family to a private room, or find other players online.

**[Play Now](https://tien-len-ruby.vercel.app)**

## What is Tien Len?

Tien Len (Tiến Lên, "Go Forward") is the most popular card game in Vietnam. Players race to empty their hand by playing increasingly powerful card combinations. Twos are the highest card. Bombs beat twos. First to empty wins.

The game supports 2–8 players, with AI opponents filling empty seats in solo mode.

## Play online

Choose **Multiplayer → Quick Match** and use a public nickname. The server seats real players at the same kind of table. Four players start immediately. With two or three players it waits up to eight seconds for a full table. You can cancel while waiting. Each turn lasts 15 seconds and play goes counterclockwise.

- **Ranked** is free. Win 12 points per opponent, lose 6 for a loss or 12 for a forfeit. Scores stop at zero. The top ten share a monthly leaderboard and your best past division stays on your record.
- **Winner Takes All** is optional and unranked. Choose 25 or 100 gold. Each player pays on the deal. The first to empty their hand gets the entire pot. Leaving forfeits the entry. If everyone else leaves before anyone goes out, the survivor gets their entry back.
- **Gold** has no cash value. Start with 300, claim 100 each day, and earn 10 for finishing a ranked hand or 30 for winning. Walkovers earn no bonus. The daily claim renews at midnight UTC. Monthly rankings reset at midnight UTC on the first of each month.
- **Collection** lets you equip extra stickers and victory effects. Mute reactions at the table. Private rooms still use a code or invitation and never affect rank or charge gold.

Public records use this browser’s guest identity. Local collectibles stay in browser storage. See [deployment requirements](docs/how-to/deploy.md) for persistent public records.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, React 19, Tailwind v4, Framer Motion |
| 3D | Three.js via React Three Fiber |
| State | Zustand |
| Multiplayer | Socket.IO with JWT authentication and SQLite for public records |
| Game Engine | Pure TypeScript, server-authoritative |
| Monorepo | Turborepo + pnpm workspaces |
| Testing | Vitest, Node test runner and Playwright |

## Project Structure

```
tien-len/
├── apps/
│   ├── web/          Next.js frontend
│   └── server/       Socket.io multiplayer server
├── packages/
│   ├── engine/       Game logic, AI, validation
│   └── shared/       Types, constants, Zod schemas
├── docs/             Diataxis-style documentation
└── turbo.json        Turborepo configuration
```

## Quick Start

```bash
# Use Node 22.13 or later for the server
# Install dependencies
npx pnpm install

# Run tests
npx pnpm --filter @tienlen/engine test

# Start the dev server
npx pnpm --filter web dev
```

Visit `http://localhost:3000` and click **Solo** to play against AI.

For multiplayer, also start the game server:

```bash
npx pnpm --filter @tienlen/server dev
```

## Documentation

All documentation follows the [Diataxis](https://diataxis.fr) framework, organized into four categories by purpose.

### Tutorials — Learning-oriented

Step-by-step lessons to get you started.

- [Getting Started](docs/tutorials/01-getting-started.md) — Set up the dev environment
- [Your First Game](docs/tutorials/02-your-first-game.md) — Play a solo game against AI
- [Host Multiplayer](docs/tutorials/03-host-multiplayer.md) — Create a room and play with friends

### How-To Guides — Task-oriented

Practical guides for specific tasks.

- [Run Tests](docs/how-to/run-tests.md) — Run and write engine tests
- [Deploy](docs/how-to/deploy.md) — Deploy frontend to Vercel and server to Docker
- [Add House Rules](docs/how-to/add-house-rules.md) — Customize game settings
- [Customize Theme](docs/how-to/customize-theme.md) — Change colors, fonts, and styles
- [Add AI Difficulty](docs/how-to/add-ai-difficulty.md) — Create harder AI opponents

### Explanation — Understanding-oriented

Background knowledge and design decisions.

- [Architecture](docs/explanation/architecture.md) — Monorepo structure and data flow
- [Game Rules](docs/explanation/game-rules.md) — Complete Tien Len rules reference
- [Security Model](docs/explanation/security-model.md) — Server-authoritative validation
- [State Management](docs/explanation/state-management.md) — Zustand two-store architecture

### Reference — Information-oriented

Technical specifications and API docs.

- [Game Engine API](docs/reference/game-engine-api.md) — TienLenGame class and utilities
- [Socket Events](docs/reference/socket-events.md) — WebSocket event contracts
- [Environment Variables](docs/reference/environment-variables.md) — Configuration reference
- [Design System](docs/reference/design-system.md) — Colors, typography, components
- [Component Library](docs/reference/component-library.md) — UI component props and usage

## Design

The harbor tables use illustrated animal portraits, Baloo 2 headings and gold controls. Your seat stays at the bottom. With four players, turns move from you to the right, across the table, then to the left.

In **Collection → Reactions & victory effects**, choose a pack of three stickers to go with Laugh, Tease and Clap. Finish games, win hands and earn XP to unlock more packs and celebrations. Use the reactions menu at any multiplayer table to mute stickers.

## License

MIT
