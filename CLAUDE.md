# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Code Style

Use comments sparingly. Only comment complex blocks where the logic isn't self-evident.

## Commands

```bash
# Initial setup (install deps, generate Prisma client, run migrations)
npm run setup

# Development server (with Turbopack)
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Run a single test file
npx vitest src/lib/__tests__/file-system.test.ts

# Lint
npm run lint

# Reset database (destructive)
npm run db:reset
```

Database schema changes require running `npx prisma migrate dev` after editing `prisma/schema.prisma`. The Prisma client is generated into `src/generated/prisma/` (not the default location).

## Architecture

UIGen is a Next.js 15 App Router application that lets users describe React components in a chat interface, then generates and previews them live using Claude AI.

### Request Flow

1. User sends a message in `ChatInterface` → `ChatProvider` (wrapping `useAIChat`) sends it to `POST /api/chat` along with the serialized virtual file system
2. The API route reconstructs the `VirtualFileSystem`, calls Claude (or `MockLanguageModel` if no API key) via Vercel AI SDK's `streamText` with two tools: `str_replace_editor` and `file_manager`
3. Claude's tool calls stream back to the client; `onToolCall` in `ChatProvider` dispatches them to `FileSystemContext.handleToolCall`, which mutates the in-memory `VirtualFileSystem` and triggers a React re-render
4. `PreviewFrame` watches `refreshTrigger` from `FileSystemContext`, runs all virtual files through `jsx-transformer.ts` (Babel standalone), creates blob URLs, and injects them into an `<iframe>` via an import map

### Virtual File System

`src/lib/file-system.ts` — `VirtualFileSystem` class holds all generated files in memory (never written to disk). It supports full CRUD plus `serialize()`/`deserialize()` for persistence. Projects saved to SQLite store the serialized VFS as JSON in `Project.data`.

### AI Tools

- **`str_replace_editor`** (`src/lib/tools/str-replace.ts`): Claude's primary file editing tool. Supports `view`, `create`, `str_replace`, and `insert` commands operating on the VFS.
- **`file_manager`** (`src/lib/tools/file-manager.ts`): Handles `rename` and `delete` on the VFS.

When `ANTHROPIC_API_KEY` is absent, `MockLanguageModel` in `src/lib/provider.ts` returns static component code, cycling through 4 multi-step mock responses.

### Preview Pipeline

`src/lib/transform/jsx-transformer.ts`:
- Transforms JSX/TSX files using Babel standalone (browser-side)
- Builds an ES module import map with blob URLs for local files and `esm.sh` URLs for third-party packages
- Creates placeholder modules for missing imports so the preview doesn't hard-fail
- Injects Tailwind CSS via CDN script tag; CSS files in the VFS are injected as `<style>` tags

Entry point resolution order: `/App.jsx` → `/App.tsx` → `/index.jsx` → `/index.tsx` → `/src/App.jsx` → `/src/App.tsx` → first `.jsx`/`.tsx` found.

### Context Architecture

Two React contexts wrap the main UI:

- **`FileSystemProvider`** (`src/lib/contexts/file-system-context.tsx`): Owns the `VirtualFileSystem` instance. Exposes file CRUD operations and `handleToolCall` which routes AI tool calls into VFS mutations. Uses `refreshTrigger` (incrementing counter) to signal re-renders since the VFS is mutable.
- **`ChatProvider`** (`src/lib/contexts/chat-context.tsx`): Wraps Vercel AI SDK's `useChat`, wires `onToolCall` to `FileSystemContext.handleToolCall`, and sends the serialized VFS with every request body.

### Auth & Persistence

- JWT sessions stored in httpOnly cookies (`src/lib/auth.ts`), using `jose`. Secret defaults to a dev constant if `JWT_SECRET` env var is unset.
- Prisma with SQLite (`prisma/dev.db`). The schema is defined in `prisma/schema.prisma` — reference it whenever you need to understand the structure of data stored in the database.
- Anonymous users can generate components; work is tracked in `src/lib/anon-work-tracker.ts` and prompted for sign-up.
- `src/middleware.ts` handles route protection.

### Key Paths

- `src/app/page.tsx` — home/project list page
- `src/app/[projectId]/page.tsx` — individual project page
- `src/app/main-content.tsx` — top-level layout with resizable panels (chat left, preview/code right)
- `src/app/api/chat/route.ts` — the only API route
- `src/lib/prompts/generation.tsx` — the system prompt sent to Claude
