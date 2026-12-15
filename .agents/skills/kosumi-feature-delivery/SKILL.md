---
name: kosumi-feature-delivery
description: >-
  Orchestrates end-to-end delivery of a new feature or module in the Kosumi
  management web app, from specification and schema/API contract to full-stack
  implementation, UI polish, QA security review, and browser verification.
  Use when implementing any non-trivial feature after Phase 2 bootstrap.
---

# Kosumi End-to-End Feature Delivery Workflow

Use this workflow to deliver each management feature predictably with spec alignment, RBAC security, and visual verification.

## Prerequisites

- `docs/adr/0001-tech-stack.md` MUST be `Accepted` and project bootstrap complete.
- Identify the target feature spec under `docs/specs/` (or create one first in Step 1).

## Steps

1. **Spec Lock**:
   - Read the target spec in `docs/specs/<feature>.md` and `docs/specs/rbac-matrix.md`.
   - If the spec does not exist or lacks binary acceptance criteria, invoke `kosumi-ba` first and get user approval before coding.
2. **Contract & Data Design**:
   - If the feature adds/changes database tables or API endpoints, verify alignment with `docs/architecture/` (and activate skill `kosumi-db-migration` for schema changes).
   - Confirm any new dependency or schema migration with the user before applying.
3. **Implementation**:
   - Delegate backend/data/API/tests to `kosumi-fullstack-dev` with explicit file scope, spec path, and required verification commands.
   - Delegate complex management screens/tables/forms to `kosumi-ui-designer` (or run in parallel if API contract is already fixed and file scopes do not overlap).
4. **Automated & Security Audit**:
   - Invoke `kosumi-qa-reviewer` to inspect the full `git diff` against the feature spec, RBAC rules, data integrity invariants, and run lint/typecheck/tests.
   - Fix all `CRITICAL` and `HIGH` findings before proceeding.
5. **Browser UI Verification** (for any UI change):
   - Start the local dev server and delegate visual verification to the `browser` subagent at **1440px** and **375px** viewports.
   - Verify: zero console/network errors, happy path works, loading/empty/error states behave cleanly, no layout overflow.

## Done Criteria

- Every acceptance criterion in `docs/specs/<feature>.md` is verified `PASS`.
- Lint, typecheck, and automated tests pass with tool-backed output.
- `kosumi-qa-reviewer` returns `PASS` or `PASS WITH MINOR NOTES` (zero `CRITICAL`/`HIGH` findings).
- UI changes visually verified at 1440px and 375px with zero runtime errors.
