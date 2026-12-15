---
name: kosumi-architecture-adr
description: >-
  Guides Phase 1 technical architecture and tech stack selection for the Kosumi
  management web app. Use when the user wants to choose or lock the tech stack,
  design system architecture, ERD, or API contracts, or author a new ADR in docs/adr/.
---

# Kosumi Architecture & Tech Stack Consultation Workflow

Use this workflow to evaluate tech stack options pragmatically, lock decisions in ADRs, and prepare the repo for clean bootstrapping.

## Prerequisites

- Read `docs/specs/00-overview.md` and `docs/specs/rbac-matrix.md` (if present). If business discovery is not yet complete, state explicit `[ASSUMPTION]`s and warn the user that stack trade-offs depend on the actual modules and scale.

## Steps

1. **Gather Technical Constraints (Max 3 Questions)**: Confirm only missing constraints that change architecture:
   - Hosting/budget preference (e.g., VPS, Cloudflare, Vercel + Supabase, self-hosted Docker)
   - Team language/framework familiarity (TypeScript full-stack vs separate backend)
   - Integration constraints (mobile app later, Excel/PDF export, third-party APIs, e-invoice/Zalo/email)
2. **Delegate Architecture Proposal**: Invoke subagent `kosumi-architect` to:
   - Verify current stable versions and capabilities of candidate stacks via `search_web`
   - Draft `docs/adr/0001-tech-stack.md` (`Status: Proposed`) comparing 2–3 pragmatic options and recommending **1 clear primary stack**
   - Draft `docs/architecture/system-design.md` (folder structure, auth/RBAC flow, error handling, audit logging, deployment topology)
3. **Human Decision Gate**: Present the comparison table, primary recommendation, cost/maintenance trade-offs, and key risks to the user. Wait for explicit confirmation before marking any ADR `Accepted`.
4. **Lock Decisions After Approval**:
   - Change `docs/adr/0001-tech-stack.md` status from `Proposed` to `Accepted` with date.
   - Update `AGENTS.md` **Current Project State** with the locked stack, canonical commands (`dev`, `build`, `lint`, `typecheck`, `test`), and directory structure.
   - Update `docs/README.md` phase tracker to `Phase 2 — Bootstrap`.

## Done Criteria

- `docs/adr/0001-tech-stack.md` is marked `Accepted` by the user.
- `docs/architecture/system-design.md` defines clear module boundaries, auth/RBAC enforcement, and deployment plan.
- `AGENTS.md` and `docs/README.md` reflect the locked stack and canonical commands.
- Zero application code or packages installed before ADR approval.
