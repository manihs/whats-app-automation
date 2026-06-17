# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start dev server (http://localhost:3000)
npm run build        # Production build + type check
npm run lint         # ESLint
npm run db:push      # Push schema changes to DB without migration history
npm run db:migrate   # Create + apply a named migration (use for production changes)
npm run db:generate  # Regenerate Prisma client after schema edits
npm run db:studio    # Open Prisma Studio GUI
```

There are no tests. TypeScript type checking is the main correctness gate — run `npx tsc --noEmit` to check without building.

After any change to `prisma/schema.prisma`, run `npm run db:generate` so the Prisma client types stay in sync.

## Architecture

**Stack:** Next.js 15 App Router · TypeScript · Tailwind CSS · Prisma + MySQL · Meta WhatsApp Cloud API v20.0

All pages are client components (`'use client'`) that fetch from API routes — there is no server-side rendering of data. The app is a single-layout SPA-style dashboard with a persistent sidebar.

### Data flow

```
Client page  →  fetch('/api/...')  →  API route  →  Prisma  →  PostgreSQL
                                                ↘  WhatsApp Graph API (send only)
Meta webhook →  /api/webhooks/whatsapp         →  Prisma  →  PostgreSQL
```

### Domain model (`prisma/schema.prisma`)

- **Contact** — a person with a unique phone number; `variables: Json` holds arbitrary key/value pairs used to fill template placeholders
- **LeadList** — a named group of contacts; many-to-many through `LeadListContact`
- **Campaign** — links a `LeadList` to a WhatsApp template; stores aggregate counters (`sentCount`, `deliveredCount`, `readCount`, `failedCount`)
- **CampaignMessage** — one row per contact per campaign run; holds `waMessageId` (returned by Meta) used to match incoming webhook status updates

### Campaign execution (`src/app/api/campaigns/[id]/run/route.ts`)

`POST /api/campaigns/[id]/run` returns 200 immediately and fires `executeCampaign()` as a detached async task (fire-and-forget). The function:
1. Deletes any existing `CampaignMessage` rows for the campaign and recreates them as `PENDING`
2. Sets campaign status to `RUNNING`
3. Loops through messages, checks for `PAUSED` status on each iteration, calls `sendTemplateMessage()`, then waits 150 ms between sends (~400 msg/min)
4. Sets status to `COMPLETED` when done

The UI polls `GET /api/campaigns/[id]` every 2.5 s while `status === 'RUNNING'` to show live progress.

**Limitation:** Fire-and-forget breaks on serverless platforms with short function timeouts (e.g. Vercel). For production scale, replace with a proper queue (BullMQ + Redis).

### WhatsApp integration (`src/lib/whatsapp.ts`)

`sendTemplateMessage()` builds the Meta Graph API payload from a `TemplateParamsConfig` stored as JSON on the `Campaign`. Each param is either:
- `{ type: 'static', value: '...' }` — a fixed string
- `{ type: 'contact_field', field: 'name' }` — resolved from the contact's `name`, `phone`, or any key in `variables`

Delivery/read status flows back via `POST /api/webhooks/whatsapp`, which matches on `waMessageId` and increments the campaign counters.

### UI conventions (`src/app/globals.css`)

Tailwind utility classes are extended with component classes in `@layer components`: `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-sm`, `.input`, `.label`, `.card`, `.badge`, `.table-th`, `.table-td`. Use these instead of repeating the underlying utilities.

`cn()` from `src/lib/utils.ts` merges Tailwind classes conditionally (clsx + tailwind-merge).

## Environment variables

All required vars are documented in `.env.example`. Copy to `.env` before running. The webhook verify token (`WHATSAPP_WEBHOOK_VERIFY_TOKEN`) is a string you choose — it must match what you register in the Meta dashboard. The webhook URL to register is `YOUR_DOMAIN/api/webhooks/whatsapp`.
