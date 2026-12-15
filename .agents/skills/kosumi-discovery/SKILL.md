---
name: kosumi-discovery
description: >-
  Guides Phase 0 business requirements discovery for the Kosumi management web app.
  Use when the user starts describing Kosumi's business domain, workflows, roles,
  or modules, or asks to create or refine the core product specification and RBAC matrix.
---

# Kosumi Business Discovery Workflow

Use this workflow to transform rough business ideas into an approved specification before choosing a tech stack or writing code.

## Prerequisites

- Check `docs/README.md` and existing files in `docs/specs/` first so prior decisions are never lost or contradicted.

## Steps

1. **Extract Core Dimensions**: From the user's description, identify:
   - Business model & core operational pain points
   - Core modules (MVP vs Phase 2+)
   - User roles (e.g., Admin, Manager, Staff, Accountant) & approval hierarchies
   - High-risk data flows (money, inventory, customer PII, reporting/export)
   - Scale & constraints (concurrent users, mobile/desktop usage, offline needs, existing tools/Excel imports)
2. **Targeted Clarification (Max 3 Questions)**: If critical dimensions are missing, ask at most 3 concise questions in Vietnamese before drafting specs. Do NOT invent Kosumi business policies.
3. **Delegate Spec Authoring**: Invoke subagent `kosumi-ba` with all verified user answers to draft:
   - `docs/specs/00-overview.md` (business goals, MVP modules, out-of-scope list, domain glossary, entity map)
   - `docs/specs/rbac-matrix.md` (role-to-permission table covering `view`, `create`, `update`, `approve`, `export`, `void/delete`)
4. **Update Index**: Update `docs/README.md` with links to the newly drafted spec files and mark status as `In Review`.
5. **Approval Gate**: Present a concise summary + all `[ASSUMPTION]` / `[TBD]` items to the user and ask for explicit approval before moving to Phase 1 (`kosumi-architecture-adr`).

## Done Criteria

- `docs/specs/00-overview.md` clearly separates **MVP** from **Out-of-Scope / Later**.
- `docs/specs/rbac-matrix.md` maps every identified role and module with zero ambiguous wildcards.
- Every unconfirmed assumption is explicitly tagged `[ASSUMPTION]` or `[TBD]`.
- User has reviewed and approved the discovery docs.
