---
name: kosumi-pr-audit
description: >-
  Runs a pre-commit and pre-PR quality, RBAC security, and spec-compliance audit
  for the Kosumi management web app. Use before committing a milestone, opening
  a pull request, or when the user asks to review changes in the workspace.
---

# Kosumi Pre-Commit & PR Audit Workflow

Use this workflow to catch regressions, security holes, and spec drift before committing or merging.

## Steps

1. **Inspect Change Surface**: Run `git status` and `git diff --stat` to verify only intended files were modified and zero secrets/env files (`.env*`, `*.key`, `*.sqlite`) are staged or untracked by mistake.
2. **Delegate Independent Audit**: Invoke subagent `kosumi-qa-reviewer` with:
   - Target branch/diff scope
   - Relevant `docs/specs/` and `docs/adr/` file paths
   - Canonical verification commands from `AGENTS.md` (lint, typecheck, unit/integration tests, build)
3. **Resolve Findings**:
   - Any `CRITICAL` or `HIGH` finding (missing server-side RBAC check, IDOR, SQL injection, float money, broken test, missing transaction on multi-step write) MUST be fixed before commit/merge.
   - Document any accepted `LOW` follow-up items cleanly rather than silently ignoring them.
4. **Re-Verify After Fixes**: Re-run the failing check(s) after fixes to confirm `PASS`.
5. **Commit Hygiene Check**: Propose a clean Conventional Commit message (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`) summarizing the verified change.

## Done Criteria

- Zero untracked/staged secret files or debug leftovers.
- `kosumi-qa-reviewer` verdict is `PASS` or `PASS WITH MINOR NOTES`.
- All project checks (lint, typecheck, tests, build) pass with recorded evidence.
