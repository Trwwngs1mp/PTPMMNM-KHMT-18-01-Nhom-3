---
name: open-source-testing
description: >-
  Plan, write, debug, or run tests for changes in an open-source project. Use
  when test design, regression coverage, flaky behavior, or verification scope
  is the main task; follow the repository's test commands and conventions.
---

# Open-source testing workflow

Use the repository's test framework, fixtures, and CI policy. Tests should
demonstrate user-visible or contract-level behavior without duplicating the
implementation in assertions.

## Workflow

1. Read the test documentation and nearby tests. Identify the layer that owns
   the behavior and the narrowest reliable command for it.
2. For a bug, write or find a regression case that captures the failure before
   the fix when practical. Confirm the test fails for the expected reason; a
   test that passes without the change does not prove the fix.
3. Assert observable behavior: inputs, outputs, state, and relevant side
   effects. Use mocks only at real boundaries; avoid asserting private call
   details that do not define the contract.
4. Cover relevant edge and failure cases, such as missing or invalid input,
   empty collections, permissions, retries, concurrency, or repeated
   operations. Choose cases that match the changed behavior rather than adding
   a generic checklist to every test.
5. Keep tests deterministic. Control time, randomness, network access, and
   shared state through the project's established fixtures. A test should not
   depend on an external service unless the project defines it as an
   integration test.
6. Run the focused test first, then the broader checks required by the change
   and project instructions. Report exact commands and results, including
   failures and checks that could not run.

For security regressions, also read
[open-source-security](../open-source-security/SKILL.md). For schema or
migration tests, read [database](../database/SKILL.md).
