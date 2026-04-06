# SaaS Portfolio Manager

A full-stack SaaS & mobile portfolio management platform with 10+ modules.

## Architecture

**Monorepo** (pnpm workspaces):
- `artifacts/api-server` — Express + TypeScript API server (port 8080)
- `artifacts/saas-portfolio` — React + Vite frontend (port varies)
- `lib/db` — Drizzle ORM + PostgreSQL schema and migrations
- `lib/api-spec` — OpenAPI 3.0 spec (`openapi.yaml`)
- `lib/api-zod` — Generated Zod validation schemas (via Orval)
- `lib/api-client-react` — Generated React Query hooks (via Orval)

## Features / Modules

1. **Dashboard** — KPI cards, financial charts, activity feed
2. **Applications** — CRUD app cards with status/type filters, app detail page
3. **Tasks & Planning** — List view + Gantt chart timeline, status updates
4. **Finance** — Budgets with utilization bars, expenses, ROI analysis charts
5. **Resources** — Team member profiles, allocations, capacity overview
6. **Monitoring** — System status per app, alerts (create/resolve), metrics charts
7. **Risks** — Risk register + probability/impact matrix visualization
8. **Notifications** — Read/unread notifications, mark-all-read
9. **Users** — RBAC (admin/manager/developer/viewer), activate/deactivate
10. **Audit Log** — Full action history

## Backend Routes

All routes prefixed with `/api`:

- `GET /api/healthz`
- `GET /api/dashboard/summary|activity|financials`
- `CRUD /api/apps` + `GET /api/apps/:id/stats`
- `CRUD /api/tasks` + `GET /api/tasks/gantt`
- `CRUD /api/finance/budgets|expenses` + `GET /api/finance/roi`
- `CRUD /api/resources` + `CRUD /api/resources/allocations` + `GET /api/resources/capacity`
- `GET|POST /api/monitoring/metrics`
- `GET|POST /api/monitoring/alerts` + `PATCH /api/monitoring/alerts/:id/resolve`
- `GET /api/monitoring/status`
- `CRUD /api/risks` + `GET /api/risks/matrix`
- `GET|POST /api/notifications` + `PATCH /api/notifications/read-all` + `PATCH /api/notifications/:id/read`
- `CRUD /api/users`
- `GET /api/audit`

## Database Schema

Tables: users, apps, tasks, budgets, expenses, resources, allocations, metrics, alerts, risks, notifications, audit_logs

## Tech Stack

- **Frontend**: React 18, Vite, Wouter (routing), TanStack Query, Recharts, Tailwind CSS, shadcn/ui
- **Backend**: Express 5, TypeScript, Drizzle ORM, Zod validation
- **DB**: PostgreSQL
- **Code gen**: Orval (OpenAPI → Zod + React Query hooks)

## Sample Data

Seeded via API calls:
- 3 users (Alice/Bob/Carol with admin/manager/developer roles)
- 3 apps (PayStream SaaS, FieldOps Mobile, Analytics Hub)
- 3 tasks with priority/status/dates
- 2 budgets, 3 expenses
- 2 resources, 3 allocations
- Monitoring metrics + 2 alerts + monitoring status
- 2 risks with risk matrix positioning
- 4 notifications
