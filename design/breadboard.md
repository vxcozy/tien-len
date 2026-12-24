# Tiến Lên

From the first deal to a rematch. Five route candidates cover solo games, shared rooms, rules and standings.

> Breadboard notation follows [Shape Up](https://basecamp.com/shapeup/1.3-chapter-04#breadboarding): places, affordances, and connection lines.
> Affordances are grouped as **Actions (DO)**, **Navigation (GO)**, and **Information shown (KNOW)**.
> Fat marker sketches of the same places: [breadboard-sketch.html](breadboard-sketch.html). Sketches decide arrangement only; this breadboard stays the source for flow.

## Coverage

| Measure | Count |
| --- | ---: |
| Sections | 4 |
| Places | 16 |
| Affordances | 106 |
| Actions | 33 |
| Navigation | 17 |
| Information shown | 56 |
| Mapped connections | 48 |
| Primary journeys | 8 |
| Open gaps | 2 |
| Unknown outcomes | 0 |
| Sketched places | 16 of 16 |
| Route candidates | 5 |
| Routes mapped | 5 |

### Sources

- **codebase**: `apps/web/src` — Working tree. Next.js App Router, React components and game stores.

### Included

- / and its rules dialog
- /lobby and /lobby/:code for multiplayer
- /game/:code including /game/solo for solo play

### Excluded

- Server internals and unexposed events

### Limits

- Source inspection only. No room entry, clipboard access or live moves.
- Multiplayer requires a guest session and a connected room. The root layout has no persistent navigation or tabs.

## App map

This bird's-eye view groups places into app sections and aggregates repeated cross-section connections.

```mermaid
flowchart LR
  S0["Home<br/>2 places · 10 affordances<br/>2 internal connections"]
  S1["Multiplayer<br/>5 places · 32 affordances<br/>10 internal connections"]
  S2["Table<br/>6 places · 50 affordances<br/>14 internal connections"]
  S3["Standings<br/>3 places · 14 affordances<br/>0 internal connections"]
  S0 <-->|"3 cross-section paths"| S2
  S0 <-->|"2 cross-section paths"| S1
  S1 <-->|"5 cross-section paths"| S2
  S3 <-->|"7 cross-section paths"| S2
  S3 -->|"1 cross-section path"| S0
  S3 -->|"4 cross-section paths"| S1
  classDef entry stroke:#1f9d5c,stroke-width:3px;
  class S0,S1 entry;
```

### Cross-section connection register

| From | To | Connections |
| --- | --- | ---: |
| Home | Table | 1 |
| Table | Home | 2 |
| Home | Multiplayer | 1 |
| Multiplayer | Home | 1 |
| Multiplayer | Table | 3 |
| Table | Multiplayer | 2 |
| Standings | Table | 1 |
| Table | Standings | 6 |
| Standings | Home | 1 |
| Standings | Multiplayer | 4 |

### Section register

| Section | Places | Affordances | Internal connections | Cross-section connections |
| --- | ---: | ---: | ---: | ---: |
| Home | 2 | 10 | 2 | 6 |
| Multiplayer | 5 | 32 | 10 | 11 |
| Table | 6 | 50 | 14 | 15 |
| Standings | 3 | 14 | 0 | 12 |

## Entry points

- **Tiến Lên** (`home`)
- **Connecting to room** (`entry`)

## Primary journeys

### Learn and deal

Read the rules before choosing Solo.

1. **Tiến Lên** — How to play → **How to play**
2. **How to play** — Close → **Tiến Lên**
3. **Tiến Lên** — Solo → **Solo table**

### Check play history

Review previous moves and return to the same hand.

1. **Tiến Lên** — Solo → **Solo table**
2. **Solo table** — Play history → **Play history**
3. **Play history** — Close → **Solo table**

### Finish a solo game

Wait for the other players and review standings.

1. **Tiến Lên** — Solo → **Solo table**
2. **Solo table** — Finished early → **Solo finish**
3. **Solo finish** — Final standings → **Solo standings**

### Host a game

Create a room, gather ready players and start.

1. **Tiến Lên** — Multiplayer → **Multiplayer**
2. **Multiplayer** — Create Room → **Host waiting room**
3. **Host waiting room** — Start Game → **Room table**

### Join friends

Enter a valid code, ready up and wait for the host.

1. **Tiến Lên** — Multiplayer → **Multiplayer**
2. **Multiplayer** — Join Room → **Guest waiting room**
3. **Guest waiting room** — Ready Up → **Guest ready**
4. **Guest ready** — Host starts → **Room table**

### Host a rematch

Return to the room for a new round after the game ends.

1. **Tiến Lên** — Multiplayer → **Multiplayer**
2. **Multiplayer** — Create Room → **Host waiting room**
3. **Host waiting room** — Start Game → **Room table**
4. **Room table** — Final standings → **Host standings**
5. **Host standings** — Play Again → **Host waiting room**

### Leave after a game

Review results as a guest and leave.

1. **Tiến Lên** — Multiplayer → **Multiplayer**
2. **Multiplayer** — Join Room → **Guest waiting room**
3. **Guest waiting room** — Ready Up → **Guest ready**
4. **Guest ready** — Host starts → **Room table**
5. **Room table** — Guest standings → **Guest standings**
6. **Guest standings** — Leave Room → **Multiplayer**

### Review early exit

Inspect the forfeit warning without leaving.

1. **Tiến Lên** — Multiplayer → **Multiplayer**
2. **Multiplayer** — Create Room → **Host waiting room**
3. **Host waiting room** — Start Game → **Room table**
4. **Room table** — Exit → **Leave room?**
5. **Leave room?** — Close → **Room table**

## Navigation

| Section | Section tabs | Screen → current tab |
| --- | --- | --- |
| Home | none | Tiến Lên |
| Multiplayer | none | Multiplayer, Connecting to room, Host waiting room, Guest waiting room, Guest ready |
| Table | none | Solo table, Solo finish, Room table, Room finish |
| Standings | none | Solo standings, Host standings, Guest standings |

**Consistency issues:** none.

## Section maps

Each map expands one section. External sections appear as compact portals instead of full place graphs.

### Home

**Places:** Tiến Lên, How to play

```mermaid
flowchart LR
  P0["Tiến Lên<br/>screen · /<br/>────────<br/>DO · Solo<br/>GO · Multiplayer<br/>GO · How to play<br/>KNOW · Vietnamese card game"]
  P1["How to play<br/>dialog · /<br/>────────<br/>GO · Close<br/>KNOW · Empty your hand first<br/>KNOW · Opening move<br/>KNOW · Beat the table<br/>KNOW · Pass<br/>KNOW · Bombs"]
  P0 -->|"How to play"| P1
  P1 -->|"Close"| P0
  B0(["Home boundary<br/>6 cross-section connections"])
  X0(["to Table"])
  B0 -->|"Solo"| X0
  X1(["to Multiplayer"])
  B0 -->|"Multiplayer"| X1
  X2(["from Multiplayer"])
  X2 -->|"Back to Home"| B0
  X3(["from Table"])
  X3 -->|"2 connections"| B0
  X4(["from Standings"])
  X4 -->|"Back to home"| B0
  classDef boundary fill:#e9f6ef,stroke:#1f9d5c,stroke-dasharray:3 3;
  class B0 boundary;
  classDef portal fill:#eceef4,stroke:#2a2950,stroke-dasharray:4 3;
  class X0,X1,X2,X3,X4 portal;
```

### Multiplayer

**Places:** Multiplayer, Connecting to room, Host waiting room, Guest waiting room, Guest ready

```mermaid
flowchart LR
  P0["Multiplayer<br/>screen · /lobby<br/>────────<br/>DO · Your name<br/>DO · Create Room<br/>DO · Room code<br/>DO · Join Room<br/>GO · Back to Home<br/>KNOW · Connecting or error"]
  P1["Connecting to room<br/>state · /lobby/:code<br/>────────<br/>DO · Copy<br/>DO · Leave Room<br/>KNOW · Room code<br/>KNOW · Connecting or unavailable<br/>KNOW · Host restored<br/>KNOW · Guest admitted<br/>KNOW · Game restored"]
  P2["Host waiting room<br/>state · /lobby/:code<br/>────────<br/>DO · Copy<br/>DO · Start Game<br/>DO · Leave Room<br/>KNOW · Room code<br/>KNOW · Players and readiness<br/>KNOW · Connection status"]
  P3["Guest waiting room<br/>state · /lobby/:code<br/>────────<br/>DO · Copy<br/>DO · Ready Up<br/>DO · Leave Room<br/>KNOW · Room code<br/>KNOW · Players and readiness<br/>KNOW · Connection status"]
  P4["Guest ready<br/>state · /lobby/:code<br/>────────<br/>DO · Copy<br/>DO · Not Ready<br/>DO · Leave Room<br/>KNOW · Room code<br/>KNOW · Players and readiness<br/>KNOW · Connection status<br/>KNOW · Host starts"]
  P0 -->|"Create Room"| P2
  P0 -->|"Join Room"| P3
  P1 -->|"Host restored"| P2
  P1 -->|"Guest admitted"| P3
  P1 -->|"Leave Room"| P0
  P2 -->|"Leave Room"| P0
  P3 -->|"Ready Up"| P4
  P3 -->|"Leave Room"| P0
  P4 -->|"Not Ready"| P3
  P4 -->|"Leave Room"| P0
  B0(["Multiplayer boundary<br/>11 cross-section connections"])
  X0(["from Home"])
  X0 -->|"Multiplayer"| B0
  X1(["to Home"])
  B0 -->|"Back to Home"| X1
  X2(["to Table"])
  B0 -->|"3 connections"| X2
  X3(["from Table"])
  X3 -->|"2 connections"| B0
  X4(["from Standings"])
  X4 -->|"4 connections"| B0
  classDef boundary fill:#e9f6ef,stroke:#1f9d5c,stroke-dasharray:3 3;
  class B0 boundary;
  classDef portal fill:#eceef4,stroke:#2a2950,stroke-dasharray:4 3;
  class X0,X1,X2,X3,X4 portal;
```

### Table

**Places:** Solo table, Solo finish, Room table, Room finish, Play history, Leave room?

```mermaid
flowchart LR
  P0["Solo table<br/>screen · /game/:code<br/>────────<br/>DO · Select cards<br/>DO · Grid or Fan<br/>DO · Sort<br/>DO · Pass<br/>DO · Play selection<br/>GO · Back to home<br/>GO · Play history<br/>KNOW · Current turn<br/>KNOW · Players and table<br/>KNOW · Dealing cards<br/>KNOW · Move guidance<br/>KNOW · Finished early<br/>KNOW · Final standings"]
  P1["Solo finish<br/>state · /game/:code<br/>────────<br/>GO · Back to home<br/>GO · Play history<br/>KNOW · Current turn<br/>KNOW · Players and table<br/>KNOW · Your finishing place<br/>KNOW · Final standings"]
  P2["Room table<br/>screen · /lobby/:code<br/>────────<br/>DO · Exit<br/>DO · Select cards<br/>DO · Grid or Fan<br/>DO · Sort<br/>DO · Pass<br/>DO · Play selection<br/>GO · Play history<br/>KNOW · Current turn<br/>KNOW · Players and table<br/>KNOW · Reconnecting<br/>KNOW · Room unavailable<br/>KNOW · Move guidance<br/>KNOW · Finished early<br/>KNOW · Final standings<br/>KNOW · Guest standings"]
  P3["Room finish<br/>state · /lobby/:code<br/>────────<br/>DO · Exit<br/>GO · Play history<br/>KNOW · Current turn<br/>KNOW · Players and table<br/>KNOW · Your finishing place<br/>KNOW · Final standings<br/>KNOW · Guest standings"]
  P4["Play history<br/>dialog · /game/:code or /lobby/:code<br/>────────<br/>GO · Close<br/>GO · Close<br/>GO · Close<br/>GO · Close<br/>KNOW · Moves or empty state"]
  P5["Leave room?<br/>dialog · /lobby/:code<br/>────────<br/>DO · Leave Room<br/>GO · Close<br/>GO · Close<br/>KNOW · Forfeit warning"]
  P0 -->|"Play history"| P4
  P0 -->|"Finished early"| P1
  P1 -->|"Play history"| P4
  P2 -->|"Exit"| P5
  P2 -->|"Play history"| P4
  P2 -->|"Finished early"| P3
  P3 -->|"Exit"| P5
  P3 -->|"Play history"| P4
  P4 -->|"Close"| P0
  P4 -->|"Close"| P2
  P4 -->|"Close"| P1
  P4 -->|"Close"| P3
  P5 -->|"Close"| P2
  P5 -->|"Close"| P3
  B0(["Table boundary<br/>15 cross-section connections"])
  X0(["from Home"])
  X0 -->|"Solo"| B0
  X1(["from Multiplayer"])
  X1 -->|"3 connections"| B0
  X2(["to Home"])
  B0 -->|"2 connections"| X2
  X3(["to Standings"])
  B0 -->|"6 connections"| X3
  X4(["to Multiplayer"])
  B0 -->|"2 connections"| X4
  X5(["from Standings"])
  X5 -->|"Play Again"| B0
  classDef boundary fill:#e9f6ef,stroke:#1f9d5c,stroke-dasharray:3 3;
  class B0 boundary;
  classDef portal fill:#eceef4,stroke:#2a2950,stroke-dasharray:4 3;
  class X0,X1,X2,X3,X4,X5 portal;
```

### Standings

**Places:** Solo standings, Host standings, Guest standings

```mermaid
flowchart LR
  P0["Solo standings<br/>state · /game/:code<br/>────────<br/>DO · Play Again<br/>GO · Back to home<br/>KNOW · You Won! or Game Over<br/>KNOW · Final order"]
  P1["Host standings<br/>state · /lobby/:code<br/>────────<br/>DO · Play Again<br/>DO · Leave Room<br/>KNOW · You Won! or Game Over<br/>KNOW · Final order<br/>KNOW · Connection status"]
  P2["Guest standings<br/>state · /lobby/:code<br/>────────<br/>DO · Leave Room<br/>KNOW · You Won! or Game Over<br/>KNOW · Final order<br/>KNOW · Connection status<br/>KNOW · Host requests rematch"]
  B0(["Standings boundary<br/>12 cross-section connections"])
  X0(["from Table"])
  X0 -->|"6 connections"| B0
  X1(["to Table"])
  B0 -->|"Play Again"| X1
  X2(["to Home"])
  B0 -->|"Back to home"| X2
  X3(["to Multiplayer"])
  B0 -->|"4 connections"| X3
  classDef boundary fill:#e9f6ef,stroke:#1f9d5c,stroke-dasharray:3 3;
  class B0 boundary;
  classDef portal fill:#eceef4,stroke:#2a2950,stroke-dasharray:4 3;
  class X0,X1,X2,X3 portal;
```

## Place catalog

### Tiến Lên

**screen** · `/` · Home · confidence: **source-confirmed**

Choose a game or read the rules.

**Evidence**

- [source] `apps/web/src/app/page.tsx:12-32`
- [source] `apps/web/src/app/layout.tsx:51-54`

**Fat marker sketch** · frame: bare · title: Tiến Lên

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | banner | Vietnamese card game | Vietnamese card game | — |
| main | button (primary) | Solo | Solo | — |
| main | button | Multiplayer | Multiplayer | — |
| footer | link | How to play | How to play | — |

#### Actions (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Solo | button | navigate → Solo table | — | source-confirmed | [source] `apps/web/src/app/page.tsx:21`<br>[source] `apps/web/src/app/game/[code]/page.tsx:13-21` |

#### Navigation (2)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Multiplayer | link | navigate → Multiplayer | — | source-confirmed | [source] `apps/web/src/app/page.tsx:25` |
| How to play | link | open → How to play | — | source-confirmed | [source] `apps/web/src/app/page.tsx:32`<br>[source] `apps/web/src/components/game/panel.tsx:13-15` |

#### Information shown (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Vietnamese card game | copy | inform: Game title and subtitle above the two modes. | — | source-confirmed | [source] `apps/web/src/app/page.tsx:15-18` |

### How to play

**dialog** · `/` · Home · confidence: **source-confirmed**

Learn how to lead, beat a play, pass and win.

**Evidence**

- [source] `apps/web/src/app/page.tsx:32-39`
- [source] `apps/web/src/components/game/panel.tsx:13-22`

**Fat marker sketch** · frame: bare · title: How to play

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | text | Empty your hand first | Empty your hand first | — |
| main | text | Opening move | Opening move | — |
| main | text | Beat the table | Beat the table | — |
| main | text | Pass | Pass | — |
| main | text | Bombs | Bombs | — |
| footer | link | Close | Close | — |

#### Navigation (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Close | link | navigate → Tiến Lên | — | source-confirmed | [source] `apps/web/src/components/game/panel.tsx:15-20` |

#### Information shown (5)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Empty your hand first | copy | inform: Play solo or invite two to eight players in total. | — | source-confirmed | [source] `apps/web/src/app/page.tsx:34` |
| Opening move | copy | inform: Include the three of spades if dealt. Otherwise use the turn indicator. | — | source-confirmed | [source] `apps/web/src/app/page.tsx:35` |
| Beat the table | copy | inform: Match the type and length with a higher play. Rank precedes suit. | — | source-confirmed | [source] `apps/web/src/app/page.tsx:36-37` |
| Pass | copy | inform: Sit out until the table clears. | — | source-confirmed | [source] `apps/web/src/app/page.tsx:38` |
| Bombs | copy | inform: Check which combinations can beat a two or a pair of twos. | — | source-confirmed | [source] `apps/web/src/app/page.tsx:39` |

### Multiplayer

**screen** · `/lobby` · Multiplayer · confidence: **source-confirmed**

Start a room or enter a code to join friends. A guest session is created or reused.

**Evidence**

- [source] `apps/web/src/app/lobby/page.tsx:15-34`
- [source] `apps/web/src/lib/auth.ts:6-28`

**Fat marker sketch** · frame: bare · title: Multiplayer

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | field | Your name | Your name | — |
| main | button (primary) | Create Room | Create Room | — |
| main | field | Room code | Room code | — |
| main | button | Join Room | Join Room | — |
| strip | status | Connecting or error | Connecting or error | — |
| footer | link | Back to Home | Back to Home | — |

1. Join requires six characters. (on Join Room)

#### Actions (4)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Your name | field | change-state: Use up to 20 characters. A blank name permits a guest name. | — | source-confirmed | [source] `apps/web/src/app/lobby/page.tsx:38-41`<br>[source] `apps/web/src/lib/auth.ts:24` |
| Create Room | button | submit → Host waiting room | While idle, after successful connection and acknowledgement | source-confirmed | [source] `apps/web/src/app/lobby/page.tsx:16-23`<br>[source] `apps/web/src/stores/multiplayer-store.ts:265-278` |
| Room code | field | change-state: Keep six uppercase letters or digits. | — | source-confirmed | [source] `apps/web/src/app/lobby/page.tsx:49-54` |
| Join Room | form | submit → Guest waiting room | Six characters, idle and accepted by the server | source-confirmed | [source] `apps/web/src/app/lobby/page.tsx:16-25`<br>[source] `apps/web/src/app/lobby/page.tsx:48-55`<br>[source] `apps/web/src/stores/multiplayer-store.ts:265-278` |

#### Navigation (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Back to Home | link | navigate → Tiến Lên | No pending request | source-confirmed | [source] `apps/web/src/app/lobby/page.tsx:60` |

#### Information shown (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Connecting or error | copy | inform: Disable the form during entry. Show failures and allow retry. | — | source-confirmed | [source] `apps/web/src/app/lobby/page.tsx:37-43`<br>[source] `apps/web/src/app/lobby/page.tsx:59`<br>[source] `apps/web/src/stores/multiplayer-store.ts:245-255` |

### Connecting to room

**state** · `/lobby/:code` · Multiplayer · confidence: **source-confirmed**

Resolve a direct room link, reconnect or recover from a failed join.

**Evidence**

- [source] `apps/web/src/app/lobby/[code]/page.tsx:15-18`
- [source] `apps/web/src/app/lobby/[code]/page.tsx:75-86`
- [source] `apps/web/src/stores/multiplayer-store.ts:291-305`

**Fat marker sketch** · frame: bare · title: Connecting to room

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | text | Room code | Room code | — |
| header | button | Copy | Copy | — |
| main | status | Connecting or unavailable | Connecting or unavailable | — |
| footer | link | Leave Room | Leave Room | — |

#### Actions (2)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Copy | button | change-state: Copy the code or display manual selection guidance. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:25-31`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:55-57` |
| Leave Room | button | navigate → Multiplayer | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:20-23`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:86`<br>[source] `apps/web/src/stores/multiplayer-store.ts:311-315` |

#### Information shown (5)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Room code | copy | inform: Share the uppercase code with friends. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:49-58` |
| Connecting or unavailable | copy | inform: Ready is disabled until the room connects. Errors may require leaving. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:75-85`<br>[source] `apps/web/src/stores/multiplayer-store.ts:166-173` |
| Host restored | system | navigate → Host waiting room | The room identifies this player as host. | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:17-18`<br>[source] `apps/web/src/stores/multiplayer-store.ts:153-164` |
| Guest admitted | system | navigate → Guest waiting room | The room joins this player as a guest. | source-confirmed | [source] `apps/web/src/stores/multiplayer-store.ts:291-297`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:17-18` |
| Game restored | system | navigate → Room table | A matching private game snapshot arrives. | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:34-38`<br>[source] `apps/web/src/stores/multiplayer-store.ts:185-200` |

### Host waiting room

**state** · `/lobby/:code` · Multiplayer · confidence: **source-confirmed**

Share the code and start when everyone is ready.

**Evidence**

- [source] `apps/web/src/app/lobby/[code]/page.tsx:42-86`
- [source] `apps/web/src/stores/multiplayer-store.ts:316-321`

**Fat marker sketch** · frame: bare · title: Host waiting room

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | text | Room code | Room code | — |
| header | button | Copy | Copy | — |
| main | list | Players and readiness | Players and readiness | — |
| footer | button (primary) | Start Game | Start Game | — |
| footer | link | Leave Room | Leave Room | — |

1. Every guest must be connected and ready. (on Start Game)

#### Actions (3)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Copy | button | change-state: Copy the code or display manual selection guidance. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:25-31`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:55-57` |
| Start Game | button | submit → Room table | At least two connected players, all guests ready | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:42-43`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:78`<br>[source] `apps/web/src/stores/multiplayer-store.ts:319-321`<br>[source] `apps/web/src/stores/multiplayer-store.ts:196` |
| Leave Room | button | navigate → Multiplayer | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:20-23`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:86`<br>[source] `apps/web/src/stores/multiplayer-store.ts:311-315` |

#### Information shown (3)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Room code | copy | inform: Share the uppercase code with friends. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:49-58` |
| Players and readiness | copy | inform: Check capacity, host, ready, waiting and offline indicators. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:59-76` |
| Connection status | copy | inform: Show connection errors and disable play until connected. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:75-82` |

### Guest waiting room

**state** · `/lobby/:code` · Multiplayer · confidence: **source-confirmed**

Confirm readiness and wait for the host.

**Evidence**

- [source] `apps/web/src/app/lobby/[code]/page.tsx:42-86`
- [source] `apps/web/src/stores/multiplayer-store.ts:316-321`

**Fat marker sketch** · frame: bare · title: Guest waiting room

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | text | Room code | Room code | — |
| header | button | Copy | Copy | — |
| main | list | Players and readiness | Players and readiness | — |
| footer | button (primary) | Ready Up | Ready Up | — |
| footer | link | Leave Room | Leave Room | — |

#### Actions (3)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Copy | button | change-state: Copy the code or display manual selection guidance. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:25-31`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:55-57` |
| Ready Up | button | change-state → Guest ready | Connected guest | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:44`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:82-83`<br>[source] `apps/web/src/stores/multiplayer-store.ts:316-318` |
| Leave Room | button | navigate → Multiplayer | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:20-23`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:86`<br>[source] `apps/web/src/stores/multiplayer-store.ts:311-315` |

#### Information shown (3)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Room code | copy | inform: Share the uppercase code with friends. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:49-58` |
| Players and readiness | copy | inform: Check capacity, host, ready, waiting and offline indicators. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:59-76` |
| Connection status | copy | inform: Show connection errors and disable play until connected. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:75-82` |

### Guest ready

**state** · `/lobby/:code` · Multiplayer · confidence: **source-confirmed**

Wait for the host or withdraw readiness.

**Evidence**

- [source] `apps/web/src/app/lobby/[code]/page.tsx:42-86`
- [source] `apps/web/src/stores/multiplayer-store.ts:316-321`

**Fat marker sketch** · frame: bare · title: Guest ready

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | text | Room code | Room code | — |
| header | button | Copy | Copy | — |
| main | list | Players and readiness | Players and readiness | — |
| footer | button (primary) | Not Ready | Not Ready | — |
| strip | status | Host starts | Host starts | — |
| footer | link | Leave Room | Leave Room | — |

#### Actions (3)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Copy | button | change-state: Copy the code or display manual selection guidance. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:25-31`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:55-57` |
| Not Ready | button | change-state → Guest waiting room | Connected guest | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:44`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:82-83`<br>[source] `apps/web/src/stores/multiplayer-store.ts:316-318` |
| Leave Room | button | navigate → Multiplayer | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:20-23`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:86`<br>[source] `apps/web/src/stores/multiplayer-store.ts:311-315` |

#### Information shown (4)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Room code | copy | inform: Share the uppercase code with friends. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:49-58` |
| Players and readiness | copy | inform: Check capacity, host, ready, waiting and offline indicators. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:59-76` |
| Connection status | copy | inform: Show connection errors and disable play until connected. | — | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:75-82` |
| Host starts | system | navigate → Room table | The host starts after everyone is ready. | source-confirmed | [source] `apps/web/src/stores/multiplayer-store.ts:196`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:34-38` |

### Solo table

**screen** · `/game/:code` · Table · confidence: **source-confirmed**

Play against three computer opponents. This route always runs solo play.

**Evidence**

- [source] `apps/web/src/app/game/[code]/page.tsx:8-21`
- [source] `apps/web/src/components/game/game-screen.tsx:79-118`

**Fat marker sketch** · frame: bare · title: Solo table

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | link | Back to home | Back to home | — |
| header | status | Current turn | Current turn | — |
| header | link | Play history | Play history | — |
| main | card | Players and table | Players and table | — |
| main | grid | Select cards | Select cards | — |
| footer | button | Grid or Fan | Grid or Fan | — |
| footer | button | Sort | Sort | — |
| footer | button | Pass | Pass | — |
| footer | button (primary) | Play selection | Play selection | — |

1. Selection is only available on your turn. (on Select cards)

#### Actions (5)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Select cards | control | change-state: Toggle cards to form a combination. | Your turn | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:110-111`<br>[source] `apps/web/src/components/card/card-grid.tsx:8-13`<br>[source] `apps/web/src/stores/game-store.ts:76-81` |
| Grid or Fan | button | change-state: Change the hand layout. Small and coarse-pointer screens start in grid view. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:37-40`<br>[source] `apps/web/src/components/game/game-screen.tsx:113`<br>[source] `apps/web/src/components/game/game-controls.tsx:37-38` |
| Sort | button | change-state: Reverse hand order. | — | source-confirmed | [source] `apps/web/src/components/game/game-controls.tsx:39`<br>[source] `apps/web/src/stores/game-store.ts:146-152` |
| Pass | button | change-state: Sit out the current trick. | Your turn and another play is on the table | source-confirmed | [source] `apps/web/src/components/game/game-controls.tsx:40`<br>[source] `apps/web/src/stores/game-store.ts:126-136` |
| Play selection | button | change-state: Play the selected cards and advance the turn. | Your turn and a legal selection | source-confirmed | [source] `apps/web/src/components/game/game-controls.tsx:41-43`<br>[source] `apps/web/src/stores/game-store.ts:106-115` |

#### Navigation (2)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Back to home | link | navigate → Tiến Lên | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:87`<br>[source] `apps/web/src/app/game/[code]/page.tsx:21` |
| Play history | link | open → Play history | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:91-96` |

#### Information shown (6)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Current turn | copy | inform: See who has the next move. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:89-90` |
| Players and table | copy | inform: Check opponents, their card counts and the combination to beat. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:100-101`<br>[source] `apps/web/src/components/game/poker-table.tsx:37-48` |
| Dealing cards | copy | inform: Local state initializes before play. | — | source-confirmed | [source] `apps/web/src/app/game/[code]/page.tsx:13-17` |
| Move guidance | copy | inform: Check opening restrictions, selection validity and the combination name. | — | source-confirmed | [source] `apps/web/src/components/game/game-controls.tsx:24-30` |
| Finished early | system | navigate → Solo finish | Your place is known while play continues. | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:103-107` |
| Final standings | system | navigate → Solo standings | The solo game ends. | source-confirmed | [source] `apps/web/src/app/game/[code]/page.tsx:19-21`<br>[source] `apps/web/src/components/game/game-screen.tsx:47-57` |

### Solo finish

**state** · `/game/:code` · Table · confidence: **source-confirmed**

Watch the remaining players after finishing. The hand controls disappear.

**Evidence**

- [source] `apps/web/src/components/game/game-screen.tsx:100-107`

**Fat marker sketch** · frame: bare · title: Solo finish

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | link | Back to home | Back to home | — |
| header | status | Current turn | Current turn | — |
| header | link | Play history | Play history | — |
| main | card | Players and table | Players and table | — |
| footer | status | Your finishing place | Your finishing place | — |

#### Navigation (2)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Back to home | link | navigate → Tiến Lên | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:87`<br>[source] `apps/web/src/app/game/[code]/page.tsx:21` |
| Play history | link | open → Play history | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:91-96` |

#### Information shown (4)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Current turn | copy | inform: See who has the next move. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:89-90` |
| Players and table | copy | inform: Check opponents, their card counts and the combination to beat. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:100-101`<br>[source] `apps/web/src/components/game/poker-table.tsx:37-48` |
| Your finishing place | copy | inform: Wait for the final standings. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:103-107` |
| Final standings | system | navigate → Solo standings | The solo game ends. | source-confirmed | [source] `apps/web/src/app/game/[code]/page.tsx:19-21`<br>[source] `apps/web/src/components/game/game-screen.tsx:47-57` |

### Room table

**screen** · `/lobby/:code` · Table · confidence: **source-confirmed**

Play a hand with other people in the same room.

**Evidence**

- [source] `apps/web/src/app/lobby/[code]/page.tsx:34-38`
- [source] `apps/web/src/components/game/game-screen.tsx:79-118`

**Fat marker sketch** · frame: bare · title: Room table

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | button | Exit | Exit | — |
| header | status | Current turn | Current turn | — |
| header | link | Play history | Play history | — |
| main | card | Players and table | Players and table | — |
| main | grid | Select cards | Select cards | — |
| footer | button | Grid or Fan | Grid or Fan | — |
| footer | button | Sort | Sort | — |
| footer | button | Pass | Pass | — |
| footer | button (primary) | Play selection | Play selection | — |

1. Selection is only available on your turn. (on Select cards)

#### Actions (6)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Exit | button | open → Leave room? | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:81-84` |
| Select cards | control | change-state: Toggle cards to form a combination. | Your turn | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:110-111`<br>[source] `apps/web/src/components/card/card-grid.tsx:8-13`<br>[source] `apps/web/src/stores/multiplayer-store.ts:325-330` |
| Grid or Fan | button | change-state: Change the hand layout. Small and coarse-pointer screens start in grid view. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:37-40`<br>[source] `apps/web/src/components/game/game-screen.tsx:113`<br>[source] `apps/web/src/components/game/game-controls.tsx:37-38` |
| Sort | button | change-state: Reverse hand order. | — | source-confirmed | [source] `apps/web/src/components/game/game-controls.tsx:39`<br>[source] `apps/web/src/stores/multiplayer-store.ts:333-337` |
| Pass | button | change-state: Sit out the current trick. | Your turn and another play is on the table | source-confirmed | [source] `apps/web/src/components/game/game-controls.tsx:40`<br>[source] `apps/web/src/stores/multiplayer-store.ts:341-342`<br>[source] `apps/web/src/stores/multiplayer-store.ts:356` |
| Play selection | button | change-state: Play the selected cards and advance the turn. | Your turn and a legal selection | source-confirmed | [source] `apps/web/src/components/game/game-controls.tsx:41-43`<br>[source] `apps/web/src/stores/multiplayer-store.ts:338-340`<br>[source] `apps/web/src/stores/multiplayer-store.ts:352-355` |

#### Navigation (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Play history | link | open → Play history | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:91-96` |

#### Information shown (8)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Current turn | copy | inform: See who has the next move. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:89-90` |
| Players and table | copy | inform: Check opponents, their card counts and the combination to beat. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:100-101`<br>[source] `apps/web/src/components/game/poker-table.tsx:37-48` |
| Reconnecting | copy | inform: Moves pause during reconnection. Errors appear above the table. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:44-45`<br>[source] `apps/web/src/stores/multiplayer-store.ts:347-355` |
| Room unavailable | system | navigate → Connecting to room | Room closes or the player loses access. | source-confirmed | [source] `apps/web/src/stores/multiplayer-store.ts:166-173`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:75-76` |
| Move guidance | copy | inform: Check opening restrictions, selection validity and the combination name. | — | source-confirmed | [source] `apps/web/src/components/game/game-controls.tsx:24-30` |
| Finished early | system | navigate → Room finish | Your place is known while play continues. | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:103-107` |
| Final standings | system | navigate → Host standings | Game ends while you are host. | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:34-38`<br>[source] `apps/web/src/components/game/game-screen.tsx:47-57` |
| Guest standings | system | navigate → Guest standings | Game ends while you are a guest. | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:34-38`<br>[source] `apps/web/src/components/game/game-screen.tsx:47-57` |

### Room finish

**state** · `/lobby/:code` · Table · confidence: **source-confirmed**

Watch the remaining players after finishing. The hand controls disappear.

**Evidence**

- [source] `apps/web/src/components/game/game-screen.tsx:100-107`

**Fat marker sketch** · frame: bare · title: Room finish

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | button | Exit | Exit | — |
| header | status | Current turn | Current turn | — |
| header | link | Play history | Play history | — |
| main | card | Players and table | Players and table | — |
| footer | status | Your finishing place | Your finishing place | — |

#### Actions (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Exit | button | open → Leave room? | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:81-84` |

#### Navigation (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Play history | link | open → Play history | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:91-96` |

#### Information shown (5)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Current turn | copy | inform: See who has the next move. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:89-90` |
| Players and table | copy | inform: Check opponents, their card counts and the combination to beat. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:100-101`<br>[source] `apps/web/src/components/game/poker-table.tsx:37-48` |
| Your finishing place | copy | inform: Wait for the final standings. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:103-107` |
| Final standings | system | navigate → Host standings | Game ends while you are host. | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:34-38`<br>[source] `apps/web/src/components/game/game-screen.tsx:47-57` |
| Guest standings | system | navigate → Guest standings | Game ends while you are a guest. | source-confirmed | [source] `apps/web/src/app/lobby/[code]/page.tsx:34-38`<br>[source] `apps/web/src/components/game/game-screen.tsx:47-57` |

### Play history

**dialog** · `/game/:code or /lobby/:code` · Table · confidence: **source-confirmed**

Inspect moves in reverse order.

**Evidence**

- [source] `apps/web/src/components/game/game-screen.tsx:91-96`
- [source] `apps/web/src/components/game/game-log.tsx:4-13`
- [source] `apps/web/src/components/game/panel.tsx:13-22`

**Fat marker sketch** · frame: bare · title: Play history

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| main | list | Moves or empty state | Moves or empty state | — |
| footer | link | Close | Close | — |

1. One Close button returns to the place that opened this dialog.

#### Navigation (4)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Close | link | navigate → Solo table | Opened from solo only | source-confirmed | [source] `apps/web/src/components/game/panel.tsx:15-20` |
| Close | link | navigate → Room table | Opened from table only | source-confirmed | [source] `apps/web/src/components/game/panel.tsx:15-20` |
| Close | link | navigate → Solo finish | Opened from finished only | source-confirmed | [source] `apps/web/src/components/game/panel.tsx:15-20` |
| Close | link | navigate → Room finish | Opened from waiting only | source-confirmed | [source] `apps/web/src/components/game/panel.tsx:15-20` |

#### Information shown (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Moves or empty state | copy | inform: See player, combination or pass, newest first. | — | source-confirmed | [source] `apps/web/src/components/game/game-log.tsx:4-13` |

### Leave room?

**dialog** · `/lobby/:code` · Table · confidence: **source-confirmed**

Decide whether to forfeit a multiplayer seat.

**Evidence**

- [source] `apps/web/src/components/game/game-screen.tsx:81-84`
- [source] `apps/web/src/components/game/panel.tsx:15-20`

**Fat marker sketch** · frame: bare · title: Leave room?

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| main | text | Forfeit warning | Forfeit warning | — |
| footer | button | Leave Room | Leave Room | — |
| footer | link | Close | Close | — |

1. One Close button returns to the place that opened this dialog.

#### Actions (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Leave Room | button | navigate → Multiplayer | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:84`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:20-23`<br>[source] `apps/web/src/stores/multiplayer-store.ts:311-315` |

#### Navigation (2)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Close | link | navigate → Room table | During play | source-confirmed | [source] `apps/web/src/components/game/panel.tsx:15-20` |
| Close | link | navigate → Room finish | After finishing early | source-confirmed | [source] `apps/web/src/components/game/panel.tsx:15-20` |

#### Information shown (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Forfeit warning | copy | inform: Leaving forfeits your seat. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:83` |

### Solo standings

**state** · `/game/:code` · Standings · confidence: **source-confirmed**

Review results and deal again.

**Evidence**

- [source] `apps/web/src/components/game/game-screen.tsx:47-71`
- [source] `apps/web/src/app/game/[code]/page.tsx:20-21`

**Fat marker sketch** · frame: bare · title: Solo standings

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | status | You Won! or Game Over | You Won! or Game Over | — |
| main | list | Final order | Final order | — |
| footer | button (primary) | Play Again | Play Again | — |
| footer | link | Back to home | Back to home | — |

#### Actions (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Play Again | button | submit → Solo table | Solo game | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:69`<br>[source] `apps/web/src/app/game/[code]/page.tsx:21` |

#### Navigation (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Back to home | link | navigate → Tiến Lên | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:71`<br>[source] `apps/web/src/app/game/[code]/page.tsx:21` |

#### Information shown (2)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| You Won! or Game Over | copy | inform: The first finisher wins. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:47-53` |
| Final order | copy | inform: Read the ranking and find your own name. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:54-65` |

### Host standings

**state** · `/lobby/:code` · Standings · confidence: **source-confirmed**

Review results and request a rematch.

**Evidence**

- [source] `apps/web/src/components/game/game-screen.tsx:47-71`
- [source] `apps/web/src/app/lobby/[code]/page.tsx:34-38`

**Fat marker sketch** · frame: bare · title: Host standings

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | status | You Won! or Game Over | You Won! or Game Over | — |
| main | list | Final order | Final order | — |
| footer | button (primary) | Play Again | Play Again | — |
| footer | link | Leave Room | Leave Room | — |

#### Actions (2)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Play Again | button | submit → Host waiting room | Connected host | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:69`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:38`<br>[source] `apps/web/src/stores/multiplayer-store.ts:322-324`<br>[source] `apps/web/src/stores/multiplayer-store.ts:174-183` |
| Leave Room | button | navigate → Multiplayer | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:71`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:20-23` |

#### Information shown (3)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| You Won! or Game Over | copy | inform: The first finisher wins. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:47-53` |
| Final order | copy | inform: Read the ranking and find your own name. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:54-65` |
| Connection status | copy | inform: A disconnected host cannot request a rematch. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:44-45`<br>[source] `apps/web/src/components/game/game-screen.tsx:67-69` |

### Guest standings

**state** · `/lobby/:code` · Standings · confidence: **source-confirmed**

Review results and wait for the host.

**Evidence**

- [source] `apps/web/src/components/game/game-screen.tsx:47-71`
- [source] `apps/web/src/app/lobby/[code]/page.tsx:34-38`

**Fat marker sketch** · frame: bare · title: Guest standings

| Region | Shape | Sketch label | Affordance | Sample data |
| --- | --- | --- | --- | --- |
| header | status | You Won! or Game Over | You Won! or Game Over | — |
| main | list | Final order | Final order | — |
| footer | status | Host requests rematch | Host requests rematch | — |
| footer | link | Leave Room | Leave Room | — |

#### Actions (1)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| Leave Room | button | navigate → Multiplayer | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:71`<br>[source] `apps/web/src/app/lobby/[code]/page.tsx:20-23` |

#### Information shown (4)

| Affordance | Kind | Outcome | Condition | Confidence | Evidence |
| --- | --- | --- | --- | --- | --- |
| You Won! or Game Over | copy | inform: The first finisher wins. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:47-53` |
| Final order | copy | inform: Read the ranking and find your own name. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:54-65` |
| Connection status | copy | inform: A disconnected host cannot request a rematch. | — | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:44-45`<br>[source] `apps/web/src/components/game/game-screen.tsx:67-69` |
| Host requests rematch | system | navigate → Guest waiting room | The host resets the room and guests return to readiness. | source-confirmed | [source] `apps/web/src/components/game/game-screen.tsx:70`<br>[source] `apps/web/src/stores/multiplayer-store.ts:174-183` |

## Open gaps

### Touch, rendering and live server timing were not observed.

Transitions reflect client handlers and event conditions. A server can reject a command.

- [source] `apps/web/src/stores/multiplayer-store.ts:245-255`

### The game route ignores its code parameter and always launches solo play.

A room link must use /lobby/:code. The /game/solo destination shares the /game/:code implementation.

- [source] `apps/web/src/app/game/[code]/page.tsx:8-21`
- [source] `apps/web/src/app/lobby/[code]/page.tsx:34-38`

## Exclusions

### /api/session

Internal guest session endpoint. No separate screen.

- [source] `apps/web/src/app/api/session/route.ts:3`
- [source] `apps/web/src/lib/auth.ts:21-28`

### Chat socket events

No visible chat action in the room or table.

- [source] `apps/web/src/stores/multiplayer-store.ts:344-346`
- [source] `apps/web/src/app/lobby/[code]/page.tsx:47-87`
- [source] `apps/web/src/components/game/game-screen.tsx:79-118`
