# Task Queue

## Overview

A full-stack task management web application where tasks are organized by urgency and priority into color-coded queues. Features JWT authentication, automated task archiving via cron jobs, and a responsive dashboard.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui
- **Auth**: JWT (bcryptjs for hashing, jsonwebtoken)
- **Cron**: node-cron (auto-archive overdue tasks, daily due-today notifications)

## Default Admin Credentials

- **Email**: admin@taskqueue.com
- **Password**: admin123

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Architecture

### Frontend (`artifacts/task-queue/`)
- React + Vite + Tailwind CSS
- wouter for routing
- shadcn/ui components
- Pages: Login, Register, Dashboard (with task tabs, modals for CRUD)
- Auth token stored in localStorage as `task_queue_token`

### Backend (`artifacts/api-server/`)
- Express 5 + TypeScript
- Routes: `/api/auth/*`, `/api/tasks/*`, `/api/dashboard/*`
- JWT middleware in `src/middlewares/auth.ts`
- Cron jobs in `src/jobs/archiveCron.ts` — archives overdue tasks every 5 minutes, daily due-today notifications at 8am

### Database Schema (`lib/db/src/schema/`)
- `users` — admin accounts with bcrypt-hashed passwords
- `tasks` — tasks with status (OPEN/READY/URGENT/PRIORITY/COMPLETED/ARCHIVED) and priority (LOW/MEDIUM/HIGH)
- `notifications` — auto-generated notifications for archive and due-today events

### Task Category Logic
- **Priority** (red): HIGH priority or due within 2 hours
- **Urgent** (amber): due within 24 hours
- **Ready** (green): due within 7 days
- **Open** (neutral): due later than 7 days
- **Completed**: marked as DONE
- **Archived**: manually archived or auto-archived when overdue

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection string (auto-provisioned)
- `JWT_SECRET` — JWT signing secret
- `SESSION_SECRET` — Session secret (pre-existing)

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
