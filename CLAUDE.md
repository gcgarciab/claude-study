# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Project Is

UIGen is an AI-powered React component generator with live preview. Users describe components in a chat interface, an LLM (Claude) generates the code via tool calls, and the result renders live in a sandboxed iframe — all without writing files to disk.

## Environment

Set `ANTHROPIC_API_KEY` in `.env` to use Claude for generation. Without it, a `MockLanguageModel` returns hardcoded counter/form/card components — useful for UI development without API costs. The real provider uses `claude-haiku-4-5`.

**Warning:** The `.env` file is committed and may contain a real API key. Rotate any exposed keys and add `.env` to `.gitignore` if not already excluded.

## Commands

```bash
npm run setup          # Install deps + generate Prisma client + run migrations
npm run dev            # Start dev server (Turbopack, port 3000)
npm run dev:daemon     # Start dev server in background (logs to logs.txt)
npm run build          # Production build
npm run lint           # ESLint
npm test               # Vitest (jsdom environment)
npx vitest run <path>  # Run a single test file
npm run db:reset       # Reset SQLite database
npx prisma generate    # Regenerate Prisma client after schema changes
npx prisma migrate dev # Apply new migrations
```

The dev script requires `NODE_OPTIONS='--require ./node-compat.cjs'` (already configured in package.json). This shim deletes `globalThis.localStorage/sessionStorage` on the server to fix Node 25+'s Web Storage API breaking SSR guard checks.

## Architecture

### Data Flow

```
User prompt → ChatProvider (useChat) → POST /api/chat/route.ts
  → streamText (AI SDK) with VirtualFileSystem tools
  → LLM emits tool calls (str_replace_editor, file_manager)
  → Server-side: tools mutate VirtualFileSystem, results saved to Prisma
  → Client-side: onToolCall mirrors mutations into FileSystemContext
  → PreviewFrame rebuilds import map + iframe from VirtualFileSystem state
```

### Key Abstractions

- **VirtualFileSystem** (`src/lib/file-system.ts`): In-memory filesystem with Map-based tree. Serializes to/from JSON for persistence. Both server (tool execution) and client (context) maintain their own instances — the server's is authoritative and saved to the DB; the client's mirrors tool calls for immediate UI updates.

- **JSX Transformer** (`src/lib/transform/jsx-transformer.ts`): Client-side Babel transpilation of virtual files into blob URLs. Builds an import map that maps `@/` aliases, resolves missing imports with placeholders, and loads third-party packages from esm.sh. Produces a full HTML document with Tailwind CDN for iframe preview.

- **Two AI tools** exposed to the LLM:
  - `str_replace_editor` (`src/lib/tools/str-replace.ts`): view/create/str_replace/insert commands on virtual files
  - `file_manager` (`src/lib/tools/file-manager.ts`): rename/delete operations

- **MockLanguageModel** (`src/lib/provider.ts`): When `ANTHROPIC_API_KEY` is absent, a mock provider returns hardcoded component code (counter/form/card). Implements `LanguageModelV1` interface with simulated streaming. Uses fewer maxSteps (4 vs 40) to prevent repetition.

### Context Providers (client)

`MainContent` wraps the app in two nested providers:
1. **FileSystemProvider** (`src/lib/contexts/file-system-context.tsx`): Owns the client-side VirtualFileSystem instance, handles tool call side-effects, tracks selected file and refresh triggers.
2. **ChatProvider** (`src/lib/contexts/chat-context.tsx`): Wraps AI SDK's `useChat`, passes serialized filesystem as `body.files` on every request, delegates tool calls to FileSystemProvider.

### Generated Code Convention

The LLM is instructed (via `src/lib/prompts/generation.tsx`) to:
- Always create `/App.jsx` as the entry point (default export)
- Use `@/` import aliases for local files
- Style with Tailwind CSS only (no hardcoded styles, no HTML files)
- Operate on a virtual root `/`

### Routes

- `/` — main page, anonymous component generation
- `/[projectId]` — load a saved project (authenticated users)
- `/api/chat` — single API route; POST receives `{ messages, files, projectId }`, streams back tool calls and text via `toDataStreamResponse()`. `maxDuration = 120`.

### Anonymous Work Tracking

Anonymous users can generate components but can't persist projects. The `anon-work-tracker` (`src/lib/anon-work-tracker.ts`) saves messages and filesystem state to `sessionStorage` so anonymous work survives page interactions. When an anonymous user signs up, this data can be claimed into a real project.

### Auth

Custom JWT auth using `jose` — no third-party auth library. Sessions stored as httpOnly cookies (7-day expiry). Server actions in `src/actions/index.ts` handle signUp/signIn/signOut/getUser. Middleware (`src/middleware.ts`) protects `/api/projects` and `/api/filesystem` routes.

### Database

The database schema is defined in the `prisma/schema.prisma` file. Reference it anytime you need to understand the structure of data stored in the database.

SQLite via Prisma. Two models: `User` and `Project`. Projects store `messages` (JSON-stringified chat history) and `data` (JSON-stringified VirtualFileSystem state). Anonymous users can generate components but cannot persist projects.

Prisma client is generated to `src/generated/prisma` (gitignored).

### Path Aliases

`@/*` maps to `./src/*` (configured in tsconfig.json).

## Testing

Vitest config is in `vitest.config.mts` file.

Tests use Vitest with jsdom and React Testing Library. Test files live alongside source in `__tests__/` directories. The `vite-tsconfig-paths` plugin ensures `@/` aliases work in tests.

## AI SDK

Uses AI SDK v4 (`ai@4.3.16`) with `@ai-sdk/anthropic` directly (not AI Gateway). Client uses the v4 `useChat` pattern with `handleSubmit`/`handleInputChange`/`input` from `@ai-sdk/react`. The chat context (`src/lib/contexts/chat-context.tsx`) wraps `useChat` and delegates `onToolCall` to the FileSystemProvider for client-side mirroring.

## Development Best Practices

- Use comments sparingly. Only comment complex, non-obvious code.

## UI Stack

- shadcn/ui (new-york style, neutral base color, lucide icons)
- Radix UI primitives
- Tailwind CSS v4
- Monaco Editor for code editing
- react-resizable-panels for the split layout
- react-markdown for chat message rendering
