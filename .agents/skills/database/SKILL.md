---
name: database
description: >-
  Design or change database schemas, queries, indexes, transactions, or data
  migrations in an open-source project. Use when persistence behavior changes;
  follow the project's actual database engine and migration framework.
---

# Database change workflow

Inspect the project's database engine and version, schema conventions, data
access layer, migration tool, and supported upgrade path before choosing a
design. Do not assume SQL dialect or transaction behavior from memory.

## Workflow

1. Trace the relevant read and write paths, ownership rules, indexes, data
   volume, and callers. Identify whether the change affects stored data, public
   APIs, or rolling upgrades.
2. Express integrity requirements in the database when appropriate, using the
   project's conventions for constraints, nullability, keys, and indexes.
   Parameterize values and use the established query layer; do not bypass
   authorization or tenant filters with raw SQL.
3. Design migrations for the project's deployment model. Consider old and new
   application versions running during rollout, backfill size, locking,
   restartability, and downgrade policy. Keep large backfills bounded and
   resumable where the project requires it.
4. Check transaction scope, isolation, race conditions, retry behavior, and
   uniqueness under concurrent requests. Do not assume a prior application
   check alone guarantees a database invariant.
5. Test migrations against representative old and new schemas, and test query
   behavior for empty, typical, and boundary cases. Use
   [open-source-testing](../open-source-testing/SKILL.md) for focused test
   design. Use [open-source-security](../open-source-security/SKILL.md) when
   access control, untrusted input, or sensitive data is involved.
6. Do not run destructive commands against a live or shared database unless
   the user explicitly requests that operation and the target is confirmed.
   Report the migration path, checks run, and operational risks that remain.
