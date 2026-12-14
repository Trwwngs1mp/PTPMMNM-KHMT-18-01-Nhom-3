---
name: open-source-development
description: >-
  Coordinate implementation work in an existing open-source project, from
  repository discovery to a verified local patch. Use for bug fixes, features,
  or maintenance; load a specialized backend, data, database, frontend,
  design, testing, Git, review, or security skill only when that part applies.
---

# Open-source development workflow

Use this skill when implementing a change in an existing open-source project.
Treat the repository's own instructions and the user's request as the source of
truth. The sibling skills divide out Git, code review, and security workflows;
none replaces the target project's own rules.

## Workflow

1. **Inspect the project and preserve its state.** Identify the repository,
   active branch or checkout, relevant packages, and existing local changes.
   Read applicable `AGENTS.md`, `CONTRIBUTING*`, `README*`, and project docs.
   Also find the license, security policy, code of conduct, supported versions,
   release notes, and governance guidance when they affect the task. Preserve
   unrelated user changes.
2. **Understand the requested outcome.** For a bug, establish the reported
   steps, actual result, and expected result. For a feature, identify its
   acceptance criteria and intended users. Use supplied issues or discussions
   as evidence; do not invent references, maintainer decisions, or requirements.
   Ask only when an unknown would materially change the solution.
3. **Determine compatibility and contribution target.** Use the repository's
   own release and branch policy to decide where the change belongs. Verify
   supported versions from current project sources rather than guessing from a
   branch name or memory. If work spans submodules, companion repositories,
   generated sources, or public interfaces, check related pieces together.
   Do not assume that a license permits relicensing or that a contributor
   agreement has been signed.
4. **Load only relevant project rules.** Map changed files to the project's
   language, architecture, formatting, security, testing, and documentation
   guidance. Read applicable sections before editing. If written guidance is
   missing, infer cautiously from maintained code and state consequential
   assumptions.
5. **Make a focused change.** Fix the cause or implement the requested
   behavior with the smallest complete patch. Preserve public interfaces unless
   the task and compatibility policy allow changing them. Update focused tests
   and user-facing documentation when needed. Avoid unrelated cleanup and new
   dependencies unless required by the task.
6. **Verify the change.** Run the focused tests and checks required by the
   project and affected behavior. For a bug fix, add or update a regression test
   that captures the reported failure when practical. Report exact commands and
   outcomes; explain checks that could not run, and never imply they passed.
7. **Route specialized work.** Read only the specialized workflow that matches
   the task and files:
   - FastAPI endpoints or services: [backend-fastapi](../backend-fastapi/SKILL.md).
   - Data exploration or metrics: [data-analysis](../data-analysis/SKILL.md).
   - Schema, queries, or migrations: [database](../database/SKILL.md).
   - React components or state: [frontend-react](../frontend-react/SKILL.md).
   - User flows or visual interaction: [ui-ux-design](../ui-ux-design/SKILL.md).
   - Test design or verification: [open-source-testing](../open-source-testing/SKILL.md).
   - Branch, commit, or pull-request work:
     [open-source-git](../open-source-git/SKILL.md).
   - Dedicated code review: [open-source-review](../open-source-review/SKILL.md).
   - Security audit or security-sensitive change:
     [open-source-security](../open-source-security/SKILL.md).
8. **Report the result.** Summarize the behavior changed, key files, checks
   actually run, and unresolved limitations. Include branch, commit, issue, or
   pull-request references only when they exist and have been verified.

## Completion boundary

A local contribution is ready when it follows the target project's applicable
rules, relevant checks have recorded outcomes, and the final report separates
verified facts from assumptions or blockers. Any requested external submission
is complete only after that action succeeds.
