---
name: WebWhatsMap architecture
description: Full-stack social neighborhood app — key decisions and structure after the complete rebuild.
---

## Stack
- **Frontend**: React + Vite, Wouter router, TanStack Query, socket.io-client, DiceBear avatars, Tailwind/Shadcn UI
- **Backend**: Express + socket.io (HTTP server wraps Express app), Drizzle ORM + PostgreSQL
- **Codegen**: Orval from OpenAPI spec → `@workspace/api-client-react` (TanStack Query hooks) + `@workspace/api-zod` (Zod schemas)

## Critical wiring
- `app.ts` exports an `http.Server` (not an Express app) — `createSocketServer(httpServer)` is called there.
- `index.ts` calls `httpServer.listen(port)` — NOT `app.listen`.
- Socket.io path is `/api/socket.io`; added to `artifact.toml` paths array.

## DB tables added
`music_requests`, `entry_requests`, `gossip_rooms`, `gossip_messages`

## DB tables extended
- `users`: added `groupId` (text), updated `avatarConfig` default shape
- `rooms`: added `requiresApproval` (boolean)
- `messages`: made `roomId` nullable (gossip messages share the type)

## In-memory socket state
`roomHosts` Map in socket.ts: tracks first socket per room as host; reassigned on disconnect.

## Rooms seeded
7 rooms: Bar do Zé, Casa da Galera, Cinema da Praça, Revoada na Praia, Parque Central, Pista de Dança, Bar Secreto (requiresApproval=true).

**Why:** Complete rebuild from scratch requested; all design decisions made to support the full feature set without incremental migration.
