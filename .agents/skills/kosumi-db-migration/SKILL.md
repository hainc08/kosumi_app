---
name: kosumi-db-migration
description: >-
  Enforces safe database modeling and schema migration practices for the Kosumi
  management web app. Use whenever designing new tables, altering columns,
  adding indexes, writing migration files, or updating seed scripts.
---

# Kosumi Database Modeling & Migration Runbook

Use this checklist before creating or executing any database schema change.

## Mandatory Modeling Checklist

1. **Audit Columns**: Every core business table MUST include `created_at`, `updated_at`, and (for user-initiated records) `created_by` / `updated_by`.
2. **Soft Delete vs Hard Delete**:
   - Business records (orders, customers, products, employees, invoices, approvals) MUST use `deleted_at` or explicit lifecycle status enums — NEVER hard `DELETE`.
   - Join/ephemeral cache tables may hard-delete only when no audit trail is required.
3. **Append-Only Ledgers**: Stock movements, financial transactions, and status/approval history MUST be stored in append-only tables (`*_logs` / `*_ledger`). NEVER overwrite historical amounts or stock quantities in place.
4. **Precision & Timezones**:
   - Money: integer minor units (e.g., `BIGINT` VND) or `NUMERIC/DECIMAL` — NEVER `FLOAT`/`REAL`/`DOUBLE`.
   - Timestamps: store in UTC (`TIMESTAMPTZ` / ISO-8601 UTC).
5. **Keys, Constraints & Indexes**:
   - Define foreign keys with explicit `ON DELETE` behavior (`RESTRICT` by default for core business links).
   - Add unique constraints for business codes (SKU, invoice code, employee code, email) accounting for soft deletes where supported.
   - Index foreign keys and common filter/sort columns (`status`, `created_at`, `deleted_at`).

## Safe Migration Procedure

1. **Review Impact First**: Document the exact schema delta and update `docs/architecture/erd.md`.
2. **Approval Gate**: Stop and ask user approval before running any destructive migration (`DROP TABLE`, `DROP COLUMN`, narrowing column types, or resetting dev/prod data).
3. **Reversibility**: Prepare a clear rollback path (down migration or backup/restore note) for every schema change.
4. **Verify Migration**:
   - Apply migration on a clean/local database.
   - Verify generated ORM/DB types stay in sync with application code.
   - Run seed script (idempotent) and verify core queries/tests pass.

## Done Criteria

- Schema satisfies all 5 modeling rules above (any exception explicitly documented in an ADR).
- `docs/architecture/erd.md` is updated to match the migration.
- Migration applies cleanly on local DB, types are regenerated, and tests pass.
