# Kosumi Management Web App (`kosumi_app`) — Agent Constitution

> **Project Phase**: Phase 0 — Discovery & Architecture (Business spec and tech stack are NOT locked yet).
> **Language**: MUST communicate with the user in Vietnamese unless the user writes in another language. Keep code identifiers, file paths, commit messages, and technical symbols in English.

## Hard Rules (MUST / NEVER)

1. **Spec Before Code**: NEVER scaffold application code, install frameworks, or design database tables until the user approves `docs/specs/00-overview.md` and `docs/adr/0001-tech-stack.md`.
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
- **Business Spec**: `[TBD]` — run skill `kosumi-discovery` with subagent `kosumi-ba` first.
- **Tech Stack**: `[TBD]` — run skill `kosumi-architecture-adr` with subagent `kosumi-architect` after discovery.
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

> Once `docs/adr/0001-tech-stack.md` is approved, update this file's **Current Project State** with the locked stack, canonical commands (`dev`, `build`, `lint`, `typecheck`, `test`), and directory layout.
