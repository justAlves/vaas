# CLAUDE.md

## Project Overview

This is **StreamVault** — an API-first video infrastructure SaaS that lets developers upload, manage, organize, and distribute video content via streaming. Think Mux/Cloudflare Stream alternative with first-class Collections API and generous free tier.

**Target audience:** Developers & SaaS companies (global, USD, EN).

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Monorepo** | Turborepo + Bun workspaces |
| **Backend** | Elysia (Bun runtime) |
| **Frontend** | Next.js 16 (App Router) |
| **Auth** | Better Auth |
| **Database** | PostgreSQL + Drizzle ORM |
| **Cache & Queues** | Redis + BullMQ |
| **Object Storage** | Cloudflare R2 |
| **Encoding** | FFmpeg (worker-based pipeline) |
| **UI** | Tailwind CSS v4 + daisyui |
| **Forms** | React Hook Form + Zod resolvers |
| **Data Fetching (client)** | TanStack Query + Axios |
| **Logging** | Pino (with pino-pretty in dev) |
| **Env Validation** | Zod (parsed at startup) |

---

## Monorepo Structure (Actual)

```
vaas/
├── apps/
│   ├── api/                    # Elysia backend (Bun)
│   │   ├── src/
│   │   │   ├── config/
│   │   │   │   ├── env.ts      # Zod env parser (validates process.env at startup)
│   │   │   │   └── logger.ts   # Pino logger instance
│   │   │   ├── db/
│   │   │   │   ├── tables/
│   │   │   │   │   ├── user.table.ts           # Better Auth: user (+ admin plugin fields)
│   │   │   │   │   ├── session.table.ts        # Better Auth: session (+ impersonatedBy, activeOrganizationId)
│   │   │   │   │   ├── account.table.ts        # Better Auth: OAuth accounts
│   │   │   │   │   ├── verification.table.ts   # Better Auth: email/token verification
│   │   │   │   │   ├── organization.table.ts   # Better Auth: organization plugin
│   │   │   │   │   ├── member.table.ts         # Better Auth: org membership
│   │   │   │   │   ├── invitation.table.ts     # Better Auth: org invitations
│   │   │   │   │   ├── api-key.table.ts        # Better Auth: API key plugin
│   │   │   │   │   ├── relations.ts            # All Drizzle relations (separate to avoid circular imports)
│   │   │   │   │   └── schema.ts               # Re-exports all tables + schema object for Better Auth adapter
│   │   │   │   ├── entities/
│   │   │   │   │   └── index.ts    # TypeScript types inferred from tables ($inferSelect / $inferInsert)
│   │   │   │   └── index.ts        # Drizzle client instance
│   │   │   ├── modules/
│   │   │   │   └── auth/
│   │   │   │       ├── index.ts    # Auth route handlers
│   │   │   │       └── service.ts  # Auth business logic
│   │   │   └── index.ts            # Elysia app entrypoint
│   │   ├── .env
│   │   ├── drizzle.config.ts
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── README.md
│   │
│   └── web/                    # Next.js 16 frontend (dashboard + landing)
│       ├── src/
│       │   ├── app/            # App Router pages and layouts
│       │   ├── components/
│       │   │   ├── ui/         # shadcn/ui components (do NOT modify directly)
│       │   │   └── ...         # Feature-specific components
│       │   ├── lib/
│       │   │   ├── api.ts      # Axios instance (centralized, with interceptors)
│       │   │   ├── query.ts    # TanStack Query client config
│       │   │   └── utils.ts    # cn() and other helpers
│       │   ├── hooks/          # Custom React hooks (incl. TanStack Query hooks)
│       │   └── styles/
│       └── package.json
│
├── packages/
│   ├── shared/                 # Shared types, constants, Zod schemas
│   └── sdk/                    # Public Node.js SDK (future)
│
├── .gitignore
├── .npmrc
├── bun.lock
├── package.json
├── turbo.json
├── CLAUDE.md
└── README.md
```

---

## Coding Conventions

### Language & Style

- **All code, comments, variables, types, and commits in English.**
- Use **Conventional Commits**: `feat:`, `fix:`, `chore:`, `refactor:`, `docs:`, `perf:`, `test:`.
- Prefer `const` over `let`. Never use `var`.
- Use arrow functions for callbacks and inline functions.
- Use named exports, avoid default exports (except Next.js pages/layouts).
- File naming: `kebab-case.ts` for files, `PascalCase` for React components.

### TypeScript

- Strict mode enabled. No `any` — use `unknown` and narrow.
- Prefer `interface` for object shapes, `type` for unions/intersections.
- Use Zod for runtime validation; derive TypeScript types from Zod schemas with `z.infer<>`.
- Shared Zod schemas go in `packages/shared`.

---

## Backend Conventions (Elysia + Bun)

### Module Pattern

The API uses a **module-based architecture**. Each domain lives in `src/modules/{domain}/`:

```
src/modules/auth/
├── index.ts      # Route handlers (thin controller — delegates to service)
└── service.ts    # Business logic, DB queries, external calls
```

Future modules follow the same pattern: `modules/videos/`, `modules/collections/`, `modules/webhooks/`, etc.

### Routes & Services

- Routes are thin controllers: validate input, call service, return response.
- Business logic lives in `service.ts` — never in route handlers.
- Use Elysia's built-in validation with `t.Object()` (TypeBox) for request/response schemas.
- Use Elysia plugins for cross-cutting concerns (auth, error handling, logging).

### Environment Variables (`src/config/env.ts`)

All environment variables are validated at startup using Zod. **Always access env through the parsed `env` object**, never raw `process.env`:

```typescript
// ✅ CORRECT — import from config
import { env } from "@/config/env";
const dbUrl = env.DATABASE_URL;

// ❌ WRONG — never access raw process.env in application code
const dbUrl = process.env.DATABASE_URL;
```

When adding a new env var:
1. Add it to the Zod schema in `src/config/env.ts`
2. Add it to `.env` (and `.env.example` if exists)
3. Import `env` from `@/config/env` wherever needed

Current env schema includes: `BETTER_AUTH_SECRET`, `DATABASE_URL`, `AXIOM_TOKEN`. Add new vars to this schema as the project grows.

### Logging (`src/config/logger.ts`)

Use the Pino logger instance everywhere in the API. **Never use `console.log`**:

```typescript
// ✅ CORRECT — use the logger
import { logger } from "@/config/logger";

logger.info("Video uploaded successfully");
logger.info({ videoId, orgId }, "Video uploaded successfully");
logger.error({ err, videoId }, "Encoding failed");
logger.warn({ orgId, usage }, "Approaching usage limit");

// ❌ WRONG — never use console
console.log("Video uploaded");
console.error("Something went wrong");
```

Logger conventions:
- Use structured logging: pass context object as first argument, message as second.
- Use appropriate levels: `logger.info()` for normal operations, `logger.warn()` for concerning but non-critical, `logger.error()` for failures, `logger.debug()` for development tracing.
- Pino with `pino-pretty` transport is configured for dev. In production, use JSON output (remove pino-pretty transport).
- Include relevant IDs in log context (`videoId`, `orgId`, `jobId`) for traceability.

### Database (Drizzle + PostgreSQL)

- Each domain has its own table file: `src/db/tables/{domain}.table.ts`.
- Drizzle client instance in `src/db/index.ts`.
- All tables have `id` (cuid2), `created_at` (timestamptz), `updated_at` (timestamptz) where applicable.
- Use `pgTable()` from `drizzle-orm/pg-core`.
- Naming: table files in `kebab-case.table.ts`, SQL table names in `snake_case` singular (`user`, `video`, `collection`), columns in `snake_case`.
- Migrations generated with `drizzle-kit generate` — never manually edit migration files.
- Use transactions (`db.transaction()`) for multi-table writes.

#### IDs — cuid2

All tables use `@paralleldrive/cuid2` for primary keys — **never** `uuid` / `gen_random_uuid()`:

```typescript
import { createId } from "@paralleldrive/cuid2";

id: text("id").primaryKey().$defaultFn(() => createId()),
```

#### Entity types

TypeScript types are inferred directly from table definitions. **Never write manual interfaces for DB rows** — use the generated types from `src/db/entities/`:

```typescript
// src/db/entities/index.ts
export type User = typeof user.$inferSelect;
export type NewUser = typeof user.$inferInsert;
```

Import in services:

```typescript
import type { User, NewUser } from "@/db/entities";
```

#### Relations

Drizzle relations live in `src/db/tables/relations.ts` — **separate from table files** to avoid circular imports. When adding a new domain table, add its relations there.

#### Better Auth tables

Better Auth tables (user, session, account, verification, organization, member, invitation, apikey) were generated via the CLI:

```bash
bun x @better-auth/cli@latest generate --config <auth-config-path> --output <output-path>
```

The `schema.ts` file re-exports all tables and exposes a `schema` object consumed by `drizzleAdapter`:

```typescript
import { schema } from "@/db/tables/schema";

database: drizzleAdapter(drizzle, { provider: "pg", schema })
```

When adding a new Better Auth plugin that requires tables, re-run the CLI to get the generated fields, then manually split into the appropriate table file and add the `$defaultFn(() => createId())` to the `id` column.

### Auth (Better Auth)

- Better Auth config/setup in `src/modules/auth/`.
- Dashboard auth: session-based (cookies).
- API auth: Bearer token (API keys) via `X-API-Key` header.
- API keys stored as hashed values (`key_hash`), with `prefix` (first 8 chars) for identification.
- Never expose raw API keys after creation — show once, then only the prefix.

### Storage (Cloudflare R2)

- Use S3-compatible SDK (`@aws-sdk/client-s3`) configured for R2 endpoint.
- Storage keys follow pattern: `{org_id}/raw/{video_id}/{filename}` for raw uploads, `{org_id}/hls/{video_id}/` for encoded output.
- All video delivery URLs are signed with expiry (pre-signed URLs).
- Thumbnails stored at `{org_id}/thumbs/{video_id}/`.

### Job Queue (BullMQ + Redis)

- Queue names are descriptive: `video:encode`, `video:thumbnail`, `webhook:dispatch`.
- Jobs include `videoId`, `orgId`, and relevant metadata.
- Workers implement retry logic with exponential backoff.
- Job progress updates are emitted for encoding status tracking.
- Use separate Redis connection for BullMQ vs cache (different `db` numbers or prefixes).

---

## Frontend Conventions (Next.js 16)

### General

- Use App Router exclusively — no Pages Router.
- Server Components by default. Add `"use client"` only when hooks/interactivity needed.
- Tailwind v4: use CSS-first configuration (`@theme` and `@plugin` in CSS), not `tailwind.config.ts`.
- Use `cn()` utility (from `lib/utils.ts`) for conditional class merging.
- **`proxy.ts`** is Next.js 16's replacement for the deprecated `middleware.ts`. Use `export async function proxy(request: NextRequest)` instead.

### daisyUI v5

daisyUI v5 is the component library. It is a native Tailwind v4 plugin — no JS config needed.

**Setup in `globals.css`:**
```css
@import "tailwindcss";
@plugin "daisyui";

@plugin "daisyui/theme" {
  name: "streamvault-dark";
  default: true;
  prefersdark: true;
  color-scheme: dark;
  /* ... color vars in OKLCH */
}
```

**Set theme on `<html>`:**
```tsx
<html data-theme="streamvault-dark">
```

**Key component classes:**
- Buttons: `btn`, `btn-primary`, `btn-outline`, `btn-ghost`, `btn-sm`
- Inputs: `input`, `input-error` — use inside `fieldset` / `fieldset-legend` / `fieldset-label` (v5 replaces `form-control`/`label`)
- Cards: `card`, `card-body`, `card-title`, `card-actions`
- Alerts: `alert`, `alert-error`, `alert-success`
- Dividers: `divider`
- Navbar: `navbar`, `navbar-start`, `navbar-center`, `navbar-end`

**Color tokens (use instead of hardcoded hex):**
- `bg-base-100` / `bg-base-200` / `bg-base-300` — backgrounds
- `text-base-content` / `text-base-content/40` — text with opacity
- `bg-primary` / `text-primary` / `btn-primary` — accent (lime green `#caff00`)
- `border-base-300` — subtle borders

**Do NOT** hardcode hex colors in components — always use daisyUI semantic tokens.

### Tailwind v4 — class naming changes

Tailwind v4 renamed some utility classes. Always use the canonical v4 form:

| v3 (old) | v4 (correct) |
|----------|--------------|
| `bg-gradient-to-r` | `bg-linear-to-r` |
| `bg-gradient-to-b` | `bg-linear-to-b` |
| `bg-gradient-to-br` | `bg-linear-to-br` |

### proxy.ts — Route Protection + i18n

Next.js 16 uses `proxy.ts` (not `middleware.ts`). Combine next-intl with auth protection:

```ts
// apps/web/proxy.ts
import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const intlMiddleware = createIntlMiddleware(routing);

export async function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/dashboard") && !sessionCookie) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if ((pathname === "/login" || pathname === "/sign-up") && sessionCookie) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
```

> The cookie check is optimistic. Always do real session validation inside each protected page.

### Auth Client (Better Auth)

```ts
// apps/web/lib/auth-client.ts
import { createAuthClient } from "better-auth/react";  // NOT "better-auth/client"
import { organizationClient, adminClient } from "better-auth/client/plugins";
import { apiKeyClient } from "@better-auth/api-key/client";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001",
  plugins: [organizationClient(), adminClient(), apiKeyClient()],
});
```

- Use `authClient.useSession()` hook for reactive session state.
- Use `authClient.signIn.email()`, `authClient.signIn.social()`, `authClient.signUp.email()`, `authClient.signOut()` for auth actions.
- Social login: `authClient.signIn.social({ provider: "google" | "github", callbackURL: "/dashboard" })`.
- Import from `"better-auth/react"` to get React hooks — `"better-auth/client"` does not expose hooks.

### Route Structure (auth pages)

Auth pages live in a route group to avoid affecting the URL:

```
app/[locale]/
├── (auth)/
│   ├── layout.tsx       # Passthrough layout
│   ├── login/page.tsx
│   └── sign-up/page.tsx
└── dashboard/page.tsx
```

### Data Fetching — TanStack Query + Axios

Client-side data fetching uses **TanStack Query** (React Query) with an **Axios instance**. The setup lives in `apps/web/src/lib/`:

**Axios instance** (`lib/api.ts`):
```typescript
// Centralized Axios instance with base URL and interceptors
import axios from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true, // send cookies for Better Auth sessions
});

// Add response interceptor for error handling (401 redirect, etc.)
```

**TanStack Query client** (`lib/query.ts`):
```typescript
import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute
      retry: 1,
    },
  },
});
```

**Query hooks pattern** — create custom hooks in `src/hooks/` that combine TanStack Query with Axios:

```typescript
// ✅ CORRECT — custom hook with TanStack Query + Axios
// hooks/use-videos.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useVideos = (params?: { status?: string }) => {
  return useQuery({
    queryKey: ["videos", params],
    queryFn: () => api.get("/v1/videos", { params }).then((res) => res.data),
  });
};

export const useDeleteVideo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (videoId: string) => api.delete(`/v1/videos/${videoId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["videos"] }),
  });
};
```

Rules:
- **Always use the `api` Axios instance** from `lib/api.ts` — never create standalone `axios.get()` calls.
- **Always wrap API calls in TanStack Query hooks** — never call Axios directly in components.
- Query keys should be descriptive arrays: `["videos"]`, `["videos", videoId]`, `["collections", collectionId, "videos"]`.
- Use `useMutation` for POST/PATCH/DELETE with `onSuccess` invalidation.
- Server Components can still use `fetch()` directly for SSR data — TanStack Query is for client-side interactivity.

### Forms — React Hook Form + Zod

All forms use **React Hook Form** with **Zod** validation via `@hookform/resolvers/zod`:

```typescript
// ✅ CORRECT pattern for forms
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const createVideoSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  collectionId: z.string().uuid().optional(),
});

type CreateVideoInput = z.infer<typeof createVideoSchema>;

export const CreateVideoForm = () => {
  const form = useForm<CreateVideoInput>({
    resolver: zodResolver(createVideoSchema),
    defaultValues: { title: "", description: "" },
  });

  const onSubmit = (data: CreateVideoInput) => {
    // call mutation here
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      {/* Use shadcn/ui Form components when available */}
    </form>
  );
};
```

Rules:
- **Every form uses `useForm` with `zodResolver`** — no manual validation logic.
- Zod schemas for forms can be co-located with the form component, or shared from `packages/shared` if also used by the API.
- Use shadcn/ui `<Form>`, `<FormField>`, `<FormItem>`, `<FormControl>`, `<FormMessage>` components for consistent styling and error display.
- Combine with `useMutation` from TanStack Query for submission:

```typescript
const mutation = useCreateVideo();

const onSubmit = (data: CreateVideoInput) => {
  mutation.mutate(data);
};

// Disable submit button with mutation.isPending
// Show error with mutation.error
```

---

## Key Domain Concepts

### Video Lifecycle

```
uploading → processing → ready → errored
```

- `uploading`: raw file being received (tus or direct upload)
- `processing`: FFmpeg encoding HLS + thumbnails
- `ready`: HLS manifest and segments available, playable
- `errored`: encoding failed (store error reason)

### Encoding Pipeline

```
Upload (tus) → R2 (raw) → BullMQ job → FFmpeg worker → HLS output → R2 (encoded) → CDN
```

Encoding generates adaptive bitrate HLS:
- 360p @ 800kbps
- 480p @ 1400kbps
- 720p @ 2800kbps
- 1080p @ 5000kbps

### Core Entities

- **Organization**: multi-tenant root. Has plan, members, API keys.
- **Video**: belongs to org. Has status, playback_id, metadata, tags.
- **Collection**: belongs to org. Groups videos with ordering.
- **CollectionVideo**: join table with `position` for ordering.
- **ViewEvent**: append-only analytics. Never update, only insert.
- **UsageDaily**: daily rollups for billing (minutes encoded/stored/delivered).

### API Design

- RESTful, versioned: `/v1/videos`, `/v1/collections`, `/v1/analytics`
- Consistent response shape: `{ data, meta? }` for success, `{ error: { code, message } }` for errors.
- Pagination: cursor-based with `?cursor=xxx&limit=20`.
- Filtering: query params (`?status=ready&tag=tutorial`).
- Webhook events: `video.uploaded`, `video.processing`, `video.ready`, `video.errored`, `video.deleted`.

---

## Error Handling

- Use a shared `AppError` class with `code` (string), `message`, `statusCode`.
- Common codes: `NOT_FOUND`, `UNAUTHORIZED`, `FORBIDDEN`, `VALIDATION_ERROR`, `RATE_LIMITED`, `INTERNAL_ERROR`, `ENCODING_FAILED`.
- Elysia global error handler catches `AppError` and formats response.
- Never expose internal errors/stack traces to the client.
- Log all errors with `logger.error()` including context (IDs, operation name).

---

## Environment Variables

All env vars are validated at startup via Zod in `apps/api/src/config/env.ts`. The app will crash on boot if any required var is missing or invalid.

```
# Database
DATABASE_URL=postgresql://...

# Redis
REDIS_URL=redis://...

# Cloudflare R2
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_URL=

# Better Auth
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=

# Logging / Observability
AXIOM_TOKEN=

# App
API_URL=http://localhost:3001
WEB_URL=http://localhost:3000
NODE_ENV=development

# Frontend (public)
NEXT_PUBLIC_API_URL=http://localhost:3001
```

---

## Commands

```bash
# Development
bun dev             # Run all apps (turbo)
bun dev:api         # Run API only
bun dev:web         # Run Next.js only

# Database
bun db:generate     # Generate Drizzle migrations
bun db:migrate      # Run migrations
bun db:push         # Push schema directly (dev only)
bun db:studio       # Open Drizzle Studio

# Build
bun build           # Build all apps
bun typecheck       # TypeScript check all

# Workers
bun worker:encode   # Start encoding worker
```

---

## Documentation Lookup — MCP Context7 (MANDATORY)

**Before writing or modifying any code that involves a project dependency, ALWAYS use the MCP Context7 server to fetch up-to-date documentation for that library.**

This is critical because libraries evolve fast and training data may be outdated. Wrong API usage wastes time and introduces bugs.

### When to use Context7

- **Before using any library API** — even if you "know" how it works, verify first.
- **Before adding a new dependency** — check the latest API surface.
- **When debugging a library-related issue** — confirm expected behavior from current docs.
- **When upgrading a package** — check for breaking changes.

### Libraries that REQUIRE Context7 lookup before use

| Library | Why |
|---------|-----|
| **Elysia** | API changes frequently between versions, plugins have specific patterns |
| **Better Auth** | Auth setup, adapters, and session handling vary by version |
| **Drizzle ORM** | Query API, schema syntax, and migration commands evolve often |
| **Next.js 16** | App Router APIs, server actions, and caching behavior change per release |
| **TanStack Query** | v5 has breaking changes from v4 (e.g., object syntax for `useQuery`) |
| **React Hook Form** | Resolver setup and form state API have subtle version differences |
| **Tailwind CSS v4** | v4 has a completely different config system (CSS-first, no `tailwind.config.ts`) |
| **daisyUI** | v5 is a complete rewrite with new component APIs and CSS-first Tailwind v4 integration |
| **BullMQ** | Worker and queue APIs differ between major versions |
| **Zod** | Schema methods and inference patterns evolve |

### How to use

```
1. Resolve the library ID with: resolve-library-id({ libraryName: "elysia" })
2. Fetch the docs with: get-library-docs({ context7CompatibleLibraryID: "...", topic: "routing" })
3. Only THEN write or modify code based on the retrieved docs.
```

**Do NOT skip this step.** Do NOT rely on memory or training data for library APIs. Always verify with Context7 first.

---



1. **Elysia on Bun** was chosen over Fastify/Node for superior I/O throughput on file uploads and streaming workloads.
2. **Drizzle over Prisma** for better SQL generation, smaller runtime, and connection pooling with `Pool` over `Client`.
3. **R2 over S3** for zero egress fees — critical cost saving for video delivery.
4. **BullMQ** for encoding queue because it's Redis-based, supports job progress, retries, and priorities.
5. **tus protocol** for resumable uploads of large video files.
6. **HLS (not DASH)** as the streaming format for broadest device compatibility.
7. **Cursor-based pagination** over offset-based for consistency with large datasets.
8. **Minutes-based pricing** (not GB-based) for simpler, more predictable billing.
9. **Pino over console** for structured JSON logging with context, levels, and observability integration (Axiom).
10. **React Hook Form + Zod** for type-safe, performant forms with validation that can be shared with the API.
11. **TanStack Query + Axios** for client-side data fetching with caching, invalidation, and optimistic updates.
12. **Zod env parser** at startup to fail fast if configuration is wrong — prevents runtime surprises.
13. **process.env** (not Bun.env) is used in `env.ts` because Bun supports it and it keeps compatibility with the Zod parsing pattern.

---

## What NOT to do

- Do NOT use raw `process.env` in application code — always import `env` from `@/config/env`.
- Do NOT use `console.log/warn/error` in the API — always use `logger` from `@/config/logger`.
- Do NOT put business logic in route handlers — use `service.ts` in the module.
- Do NOT call Axios directly in components — wrap in TanStack Query hooks.
- Do NOT create standalone `axios.get/post` calls — use the centralized `api` instance from `lib/api.ts`.
- Do NOT write manual form validation — use React Hook Form + zodResolver.
- Do NOT use `useEffect` for data fetching in Next.js — use Server Components, server actions, or TanStack Query hooks.
- Do NOT manually edit Drizzle migration files.
- Do NOT use `uuid` / `gen_random_uuid()` for IDs — always use `createId()` from `@paralleldrive/cuid2`.
- Do NOT write manual TypeScript interfaces for DB rows — infer from `$inferSelect` / `$inferInsert`.
- Do NOT put Drizzle relations inside table files — keep them in `relations.ts` to avoid circular imports.
- Do NOT store raw API keys — only store hashed values.
- Do NOT use `middleware.ts` — Next.js 16 uses `proxy.ts` instead.
- Do NOT hardcode hex colors in components — use daisyUI semantic tokens (`bg-primary`, `text-base-content`, etc.).
- Do NOT use `bg-gradient-to-*` — use `bg-linear-to-*` (Tailwind v4 canonical names).
- Do NOT use `z.string().email()` — use `z.email()` directly (Zod v4).
- Do NOT use Pages Router in Next.js — App Router only.
- Do NOT commit `.env` files.
- Do NOT use `any` type — use `unknown` and narrow with type guards or Zod.
- Do NOT write or modify code using a library without first consulting MCP Context7 for up-to-date docs.