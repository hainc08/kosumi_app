# Kosumi Management Web App (`kosumi_app`) — Agent Constitution

> **Project Phase**: Phase 3 — Feature delivery on an existing, deployed app. The tech stack is locked (see below).
> **Language**: MUST communicate with the user in Vietnamese unless the user writes in another language. Keep code identifiers, file paths, commit messages, and technical symbols in English.

## Hard Rules (MUST / NEVER)

1. **Spec Before Code**: For a new module or a schema change, write or update a spec in `docs/specs/` and get user approval before coding. NEVER swap frameworks or add a new stack component without an approved ADR.
2. **Evidence Over Assumptions**: State only what you can verify from workspace files or tool output. Label any unconfirmed assumption as `[ASSUMPTION]` and any open requirement as `[TBD]`. NEVER invent business rules, API endpoints, roles, or tech stack decisions.
3. **Human Approval Gates**: MUST stop and ask for explicit user approval before:
   - Deleting files or directories
   - Locking or changing an ADR (`docs/adr/`) or database schema
   - Adding or upgrading dependencies
   - Running destructive commands (database resets, force pushes, bulk deletes)
4. **Credential Safety**: NEVER hardcode API keys, tokens, passwords, connection strings, or `.env` values in code, docs, prompts, or commit history. Always reference environment variable names only.
5. **Minimal Scope**: Deliver only what was requested. NEVER add unrequested features, abstractions, or broad refactors.

## Current Project State

- **Repository**: `kosumi_app` (Management Web Application for Kosumi Company)
- **Business Spec**: Existing modules are described in `docs/archive/workshop_pro_spec.md` (historical). New specs go in `docs/specs/`.
- **Tech Stack (locked)**:
  - Backend: NestJS 11, TypeORM 0.3 (`synchronize: false`, migrations only), MariaDB 10.11, Swagger at `/api/docs`, global prefix `api`.
  - Frontend: React 18, Vite 5, React Query 5, Zustand, React Hook Form + zod, Vanilla CSS (tokens in `frontend/src/styles/tokens.css`).
  - Deploy: Plesk (Mat Bao). `scripts/build-deploy.ps1` rebuilds `deploy/` (committed), server runs `git pull`. Never edit `deploy/` by hand.
- **Directory Layout**: `backend/src/modules/*` (feature modules), `backend/src/database/{migrations,seeds}`, `backend/database/demo` (demo SQL), `frontend/src/{pages,components,api,hooks,store,utils}`, `frontend/tests`, `docs/`.
- **Canonical Commands**:
  - Backend: `npm run start:dev`, `npm run build`, `npx jest --testPathIgnorePatterns e2e` (unit), `npm run test:e2e` (needs MariaDB), `npm run migration:run`, `npm run seed`.
  - Frontend: `npm run dev`, `npm run build` (includes typecheck), `npm test`, `npm run lint`.
- **Canonical Docs**:
  - `docs/README.md` — Documentation index & phase tracker
  - `docs/specs/` — Business requirements, RBAC matrix, feature specs
  - `docs/adr/` — Architecture Decision Records (tech stack, auth, DB, hosting)
  - `docs/architecture/` — System design, ERD, API contracts

## Specialist Subagent Roster

Delegate sizeable or specialized work to the workspace plugin `kosumi-agents`:

| Subagent | Role | When to Invoke |
| :--- | :--- | :--- |
| `kosumi-ba` | Business Analyst & Spec Writer | Turning user ideas into PRDs, RBAC matrices, user flows, acceptance criteria in `docs/specs/`. |
| `kosumi-architect` | Solution Architect & Tech Lead | Consulting & locking tech stack, system design, ERD, API contracts, and ADRs in `docs/adr/` and `docs/architecture/`. |
| `kosumi-fullstack-dev` | Full-Stack Implementer | Implementing approved features (backend, DB, frontend wiring) with tests and typechecks. |
| `kosumi-ui-designer` | Management UI/UX Specialist | Designing & building enterprise admin layouts, data tables, forms, KPI dashboards, responsive states. |
| `kosumi-qa-reviewer` | QA, Security & Code Reviewer | Auditing diffs, RBAC/security, edge cases, and running verification commands (read-only code audit). |

## Workflow Skills (Progressive Disclosure)

Activate the matching skill before executing a workflow:

1. `kosumi-discovery` — Phase 0: Business discovery interview & core spec authoring.
2. `kosumi-architecture-adr` — Phase 1: Tech stack comparison, ADR writing & project bootstrap plan.
3. `kosumi-feature-delivery` — Phase 2+: Spec → Contract → Build → Automated + Browser verification.
4. `kosumi-web-design` — Enterprise UI/UX design system, page anatomy, Vietnamese typography & visual polish.
5. `kosumi-db-migration` — Safe schema modeling, audit fields, migrations & rollback plans.
6. `kosumi-pr-audit` — Pre-commit / pre-PR quality, security, and acceptance-criteria audit.

## Standard Delivery Lifecycle

```text
Phase 0 (Discovery)     -> kosumi-ba + kosumi-discovery        -> docs/specs/00-overview.md & rbac-matrix.md
Phase 1 (Architecture)  -> kosumi-architect + kosumi-architecture-adr -> docs/adr/0001-tech-stack.md & system-design.md
Phase 2 (Bootstrap)     -> Lock stack in AGENTS.md -> Scaffold repo cleanly
Phase 3+ (Features)     -> kosumi-feature-delivery (BA -> Dev/UI -> QA Reviewer -> Browser check)
```

> Phases 0–2 are done in practice: the app already runs in production with demo data. New work follows Phase 3+.
