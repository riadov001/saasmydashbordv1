# SaaS Portfolio Manager

A full-stack SaaS & mobile portfolio management platform with authentication, RBAC, Kanban, and real-time monitoring.

## Architecture

**Monorepo** (pnpm workspaces):
- `artifacts/api-server` — Express + TypeScript API server (port 8080)
- `artifacts/saas-portfolio` — React + Vite frontend (port varies)
- `lib/db` — Drizzle ORM + PostgreSQL schema and migrations
- `lib/api-spec` — OpenAPI 3.0 spec (`openapi.yaml`)
- `lib/api-zod` — Generated Zod validation schemas (via Orval)
- `lib/api-client-react` — Generated React Query hooks (via Orval)

## Authentication & RBAC

JWT-based auth with cookie + localStorage token. Roles:
- **root_admin** — Full CRUD + system config + user management + audit log
- **super_admin** — CRUD Finance/Billing/Management + full display, no user role mgmt
- **admin** — Manages own team + assigned apps (appIds field)
- **developer** — Create tasks on assigned apps
- **viewer** — Read only

Auth endpoints: `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, `POST /api/auth/register`

Default accounts:
- root@admin.com / Root@2024! (root_admin)
- super@admin.com / Super@2024! (super_admin)
- admin@team.com / Admin@2024! (admin)

## Features / Modules

1. **Dashboard** — KPI cards, financial charts, activity feed
2. **Applications** — CRUD app cards with status/type filters, app detail page (11 apps)
3. **Tasks / Kanban** — Drag-and-drop Kanban (todo/in_progress/review/done/blocked) + List + Gantt views
4. **Finance** — Budgets with utilization bars, expenses, ROI analysis (admin+)
5. **Resources** — Team member profiles, allocations, capacity overview (admin+)
6. **Monitoring** — System status per app, alerts (create/resolve), metrics charts
7. **Risks** — Risk register + probability/impact matrix (admin+)
8. **Notifications** — Unread bell, mark-all-read dropdown, push notifications (browser)
9. **Users** — Full RBAC management with password setting, app access assignment (super_admin+)
10. **Audit Log** — Full action history (root_admin only)

## Responsive Design

- Mobile hamburger sidebar (slide-in drawer on mobile, fixed on lg+)
- Sticky header with notification bell + role badge + push notification enable
- All pages use responsive grid layouts (1-col mobile, multi-col desktop)

## Backend Routes

All routes prefixed with `/api`:
- Auth: `POST /api/auth/login|logout|register`, `GET /api/auth/me`
- `GET /api/healthz`
- `GET /api/dashboard/summary|activity|financials`
- `CRUD /api/apps` + `GET /api/apps/:id/stats`
- `CRUD /api/tasks` + `GET /api/tasks/gantt`
- `CRUD /api/finance/budgets|expenses` + `GET /api/finance/roi`
- `CRUD /api/resources` + allocations + capacity
- `GET|POST /api/monitoring/metrics|alerts|status`
- `CRUD /api/risks` + matrix
- `GET|POST /api/notifications` + read-all + read/:id
- `CRUD /api/users`
- `GET /api/audit`

## Database Schema

Tables: users (+ password_hash, app_ids columns), apps, tasks, budgets, expenses, resources, allocations, metrics, alerts, risks, notifications, audit_logs

## Tech Stack

- **Frontend**: React 18, Vite, Wouter, TanStack Query, @dnd-kit (Kanban), Recharts, Tailwind CSS, shadcn/ui
- **Backend**: Express 5, TypeScript, Drizzle ORM, Zod, bcryptjs, jsonwebtoken
- **DB**: PostgreSQL
- **Auth**: JWT (cookie + Bearer token), bcrypt password hashing
- **Notifications**: Browser Push API (service worker in /public/sw.js)
- **Code gen**: Orval (OpenAPI → Zod + React Query hooks)

## Portfolio Data

11 apps: 3 demo seeds + 8 real Replit projects (MyJantes, Workly, Laveries, OpenAI AutoReport, MyTools)
