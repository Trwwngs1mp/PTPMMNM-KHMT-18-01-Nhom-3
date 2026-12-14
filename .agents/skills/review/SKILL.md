---
name: open-source-review
description: >-
  Review a change in an open-source repository against its requirements,
  project conventions, and runtime behavior. Use for a diff, commit, or pull
  request review; do not use as the default implementation workflow.
---

# Open-source code review

Review the exact revision under review. Start with the repository's review
guidelines and the change's issue or pull-request context when available.
Keep the review read-only unless the user separately asks for fixes.

## Process

1. **Pin the change.** Identify the base and head revisions from the checkout
   and inspect the diff from those revisions. Do not review a copied patch when
   the repository can provide the actual change. If revisions or the intended
   target are unclear, state that limitation.
2. **Map the change.** List changed files and read the relevant project
   conventions, tests, interfaces, and caller code. Follow generated-code,
   migration, compatibility, and cross-repository guidance where applicable.
3. **Check correctness.** For each changed behavior, look for a concrete input
   or state that produces a wrong result: boundary values, missing data,
   permissions, retries, repeated calls, concurrency, platform/version
   differences, and failure paths when relevant. Check tests against the
   reported problem and inspect whether shared callers remain compatible.
4. **Check specialized risk.** Read
   [open-source-security](../open-source-security/SKILL.md) when the diff
   changes a security boundary or the user asks for a security review. Do not
   treat a keyword match as a finding; trace the data flow and attack
   preconditions.
5. **Report actionable findings.** Each finding includes severity, exact file
   and line, the failure scenario, its impact, and a concrete fix. Distinguish
   confirmed defects from questions or missing evidence. If there are no
   findings, say what scope and revisions were reviewed and name any checks
   that were not run.

Do not edit the code during a review unless the user asks you to fix findings.
