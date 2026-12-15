---
trigger: always_on
---

# Kosumi Core Engineering Rules

## Execution Discipline

- **Single Source of Truth**: Treat `docs/specs/` and `docs/adr/` as authoritative. If code conflicts with an approved spec or ADR, stop and flag the conflict instead of silently guessing.
- **No Unrequested Scaffolding**: Only touch the modules and files the task needs. Do not add new frameworks or top-level folders without an approved ADR.
- **Deterministic Verification**: Never claim a change works without running the relevant verification command (typecheck, lint, unit/integration test, or browser verification) and reporting the exact result.
- **Explicit Blockers**: If a requirement is ambiguous and materially changes data modeling, permissions, or UX, stop and ask concise clarifying questions (max 3 at a time) before writing code.

## Git & Change Hygiene

- Keep commits and diffs scoped to one logical deliverable.
- Use Conventional Commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
- NEVER commit `.env`, `.env.local`, private keys, credentials, or local database dumps.
- NEVER rewrite git history (`--force`, `reset --hard`) without explicit user confirmation.

## Output & Reporting Contract

When completing any non-trivial task, report concisely in Vietnamese:
1. **Kết quả chính** (what changed, with clickable file links)
2. **Xác minh** (exact commands run or files verified, PASS/FAIL)
3. **Giả định / Điểm cần chốt** (any `[ASSUMPTION]` or `[TBD]`, if applicable)
