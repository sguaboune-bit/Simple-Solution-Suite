# QuickInvoice

A clean invoice and client management app for freelancers and small businesses. Create professional invoices in seconds, track payment status, manage clients, and see revenue analytics — all from a focused, fast web app.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/quick-invoice run dev` — run the frontend (port 25912)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
  - After codegen, run: `sed -i 's/zod\.int()/zod.number()/g' lib/api-zod/src/generated/api.ts` (Orval v8 emits Zod v4 syntax; this patches it for Zod v3)
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (auto-provisioned)
- Required env: `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` — auto-provisioned by Clerk setup

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind v4, shadcn/ui, wouter, TanStack Query, Recharts
- Auth: Clerk (Replit-managed, cookie-based on web)
- API: Express 5, Zod validation
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (v3), drizzle-zod
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle table definitions (users, clients, invoices, lineItems)
- `artifacts/api-server/src/routes/` — Express route handlers (users, clients, invoices, lineItems, dashboard)
- `artifacts/api-server/src/middlewares/requireAuth.ts` — Clerk auth + JIT user provisioning
- `artifacts/quick-invoice/src/pages/` — All frontend pages
- `artifacts/quick-invoice/src/components/Shell.tsx` — App shell with sidebar navigation

## Architecture decisions

- **Free/Premium freemium**: Free tier enforced server-side (3 clients, 5 invoices/month). 403 response when limit hit.
- **JIT user provisioning**: On first authenticated API call, `requireAuth` middleware creates a DB user row from the Clerk session. No separate registration step.
- **Invoice totals**: Recalculated server-side whenever line items are added/updated/deleted — never trusted from client.
- **dueDate stored as text**: The DB column is `text` (YYYY-MM-DD string). Zod coerces to `Date` in validation, so routes manually convert back to ISO date string before inserting.
- **Orval + Zod v3 patch**: Orval v8 generates `zod.int()` (Zod v4 syntax). After codegen, patch with `sed` to replace with `zod.number()`.

## Product

- **Landing page** — explains the product for signed-out users with CTA to sign up
- **Dashboard** — stats cards (total revenue, unpaid, overdue), recent invoices list, monthly revenue bar chart
- **Invoices** — full list with status filter (draft/sent/paid/overdue), create/edit/delete
- **Invoice detail** — line-item editor, status controls (draft → sent → paid), printable layout
- **Clients** — client list with invoice count, create/edit/delete
- **Settings** — profile editor (business name, email) + plan upgrade CTA

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After running codegen, always run the Zod v3 patch: `sed -i 's/zod\.int()/zod.number()/g' lib/api-zod/src/generated/api.ts`
- Clerk development keys show a warning in the console — expected, not a bug
- `tailwindcss({ optimize: false })` is set in vite.config.ts — required for Clerk themes to render correctly in prod builds (prevents nested @layer reordering)
- Clerk proxy path `/api/__clerk` is hardcoded in the clerkProxyMiddleware template

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `clerk-auth` skill for auth customization and troubleshooting
