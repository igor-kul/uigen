# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run setup       # First-time setup: install deps, generate Prisma client, run migrations
npm run dev         # Start dev server at http://localhost:3000 (uses Turbopack)
npm run build       # Production build
npm test            # Run tests with Vitest
npx vitest run src/path/to/file  # Run a single test file
npx prisma migrate dev           # Apply schema changes and generate new migration
npx prisma generate              # Regenerate Prisma client after schema changes
```

Set `ANTHROPIC_API_KEY` in `.env` for real AI generation. Without it, the mock provider returns static components.

## Architecture

**UIGen** is a Next.js 15 (App Router) app where users describe React components in chat and Claude generates them with live preview.

### Core Data Flow

1. User types in `ChatInterface` → `useChat()` (Vercel AI SDK) sends messages + current file system to `/api/chat`
2. `/api/chat/route.ts` calls Claude with two tools: `str_replace_editor` (view/create/edit files) and `file_manager` (rename/delete)
3. Streaming tool calls flow back to client; `file-system-context.tsx` handles each tool call via `handleToolCall()`, updating the in-memory `VirtualFileSystem`
4. `PreviewFrame.tsx` watches for file changes, transforms JSX with Babel Standalone, generates an import map for ESM CDN dependencies, and injects the result into a sandboxed iframe

### Database Schema

The database schema is defined in `prisma/schema.prisma`. Reference it anytime you need to understand the structure of data stored in the database.

`messages` and `data` on `Project` are JSON strings, not typed columns — deserialization happens in the app layer.

Prisma client is generated to `src/generated/prisma/` and accessed via a singleton in `src/lib/prisma.ts`.

### Virtual File System

`src/lib/file-system.ts` — `VirtualFileSystem` class. No disk I/O; all files live in memory Maps. Claude always creates `/App.jsx` as the entry point (required). The file system state is serialized as JSON and stored in `Project.data` (SQLite via Prisma).

The serialization contract: client sends `files: fileSystem.serialize()` (Record<path, FileNode>) in the API request body; the server deserializes it, tools mutate it, and the client applies each mutation via `handleToolCall()` as tool calls stream back.

### AI Provider

`src/lib/provider.ts` — returns either the real Anthropic provider (`claude-haiku-4-5`) or a `MockLanguageModel` that simulates multi-step tool calls without an API key. The model used for generation is `claude-haiku-4-5`.

The system prompt in `/api/chat/route.ts` uses `cacheControl: { type: "ephemeral" }` to reduce API costs on repeated calls.

### Context Providers

- `file-system-context.tsx` — owns `VirtualFileSystem` state, exposes file CRUD + `handleToolCall()` + `refreshTrigger`
- `chat-context.tsx` — wraps `useChat()`, wires tool call results back to the file system context

`refreshTrigger` is an incrementing number used to force re-renders without mutating object references.

### Preview Pipeline

`PreviewFrame.tsx`:
1. Reads all files from the virtual FS
2. Transforms JSX → JS via `@babel/standalone` (`jsx-transformer.ts`)
3. Builds an import map mapping `react`, `react-dom`, etc. to `esm.sh` CDN
4. Injects generated HTML into `<iframe srcdoc>`

Entry points resolved in order: `/App.jsx`, `/App.tsx`, `/index.jsx`, `/index.tsx`.

### Authentication

JWT-based via `src/lib/auth.ts` (uses `jose`, HS256, 7-day expiry). Sessions stored in httpOnly cookies. Falls back to `"development-secret-key"` if `JWT_SECRET` is unset. Server Actions in `src/actions/` handle auth and project CRUD — all protected by `getSession()`.

Anonymous users can use the app without saving. `anon-work-tracker.ts` persists their work to `sessionStorage` (lost on browser close). On sign-in, `use-auth.ts` migrates anonymous work into a named project and clears sessionStorage.

### Tools

Defined in `src/lib/tools/`:
- `str-replace.ts` — `str_replace_editor` tool: supports `view`, `create`, `str_replace`, `insert` commands (`undo_edit` returns an error)
- `file-manager.ts` — `file_manager` tool: supports rename and delete

### Path Aliases

`@/*` → `src/*`. Claude's system prompt (`src/lib/prompts/generation.tsx`) instructs the AI to use this alias for imports between generated files.

### Key Constraints

- Claude's responses are limited to 10,000 tokens, 40 tool steps (4 for mock provider)
- Generated components must use Tailwind CSS for styling (no inline styles)
- `/App.jsx` must always exist as the preview entry point
- Projects belong to users via optional `userId` in the `Project` model (supports anonymous projects)
