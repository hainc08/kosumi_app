---
trigger: model_decision
description: Apply when designing database schemas, API endpoints, authentication, RBAC authorization, financial/inventory mutations, or sensitive data handling for Kosumi.
---

# Kosumi Security & Data Integrity Rules

## Authorization & Access Control (RBAC)

- **Default Deny**: Every API route, server action, and mutation MUST enforce authentication and role/permission checks on the server. NEVER rely on frontend-only button hiding.
- **RBAC Matrix Compliance**: Check `docs/specs/rbac-matrix.md` before implementing any new endpoint or mutation. If a permission rule is missing, mark `[TBD]` and confirm with the user.
- **Least Privilege**: Separate read, create, update, approve, export, and delete permissions where business risk requires it.

## Data Integrity & Auditability

- **Audit Columns**: Every core business table MUST include `created_at`, `updated_at`, and where relevant `created_by` / `updated_by`.
- **Soft Delete for Business Records**: Core entities (orders, invoices, customers, employees, inventory logs, financial records) MUST use soft delete (`deleted_at` or status transitions like `cancelled`/`voided`) rather than hard `DELETE`.
- **Immutable Ledger / History**: Financial transactions, inventory stock movements, and approval transitions MUST be recorded as append-only history/audit logs — NEVER overwrite historical entries in place.
- **Transactional Mutations**: Multi-step state changes (e.g., creating an order + deducting stock + recording payment) MUST run inside a single database transaction.
- **Money & Time Precision**: NEVER store money in floating-point (`float`/`double`). Use integer minor units (e.g., VND integer) or fixed-precision `DECIMAL`/`NUMERIC`. Store timestamps in UTC and format to `Asia/Ho_Chi_Minh` (`UTC+7`) in the UI.

## Input Validation & Secret Hygiene

- Validate all external inputs (request body, query params, path params, file uploads) at the server boundary with a strict schema validator.
- Use parameterized queries / ORM bindings ONLY — NEVER concatenate user input into SQL or shell commands.
- NEVER log passwords, auth tokens, session cookies, or full secret keys.
