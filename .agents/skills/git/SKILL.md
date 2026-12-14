---
name: open-source-git
description: >-
  Apply a project's Git and contribution conventions when selecting a branch
  target, preparing commits, or preparing a pull request for an open-source
  repository. Use for contribution workflow questions, not general Git usage.
---

# Open-source Git workflow

The repository's contribution guide and maintainer policy take precedence over
these general steps. Do not assume every project uses the same branch model,
commit format, sign-off, or release process.

## Before changing Git state

1. Read `CONTRIBUTING*`, release and branch documentation, and any relevant
   maintainer instructions.
2. Inspect the current branch, remotes, upstream relationship, status, and
   existing commits. Preserve unrelated staged, unstaged, and untracked work.
3. Confirm the intended base branch and supported release target from project
   sources. If the target cannot be established, ask instead of guessing.
4. Create or switch branches only as needed for the requested task. Do not
   rewrite shared history or discard work that is not part of the task.

## Commits

- Follow the project's required header, body, trailers, sign-off, and
  attribution format.
- Keep each commit focused on a coherent change. Explain the reason and impact
  when the project's format calls for a body; do not merely restate the diff.
- Use only issue IDs, `Fixes` references, co-authors, sign-offs, and benchmark
  results that have been verified. Never invent them.
- Stage explicit task files and inspect the staged diff before committing.
- Commit only when requested or when the surrounding workflow clearly
  authorizes committing.

## Pull requests and remote actions

- Target the documented base branch and include only commits intended for the
  contribution.
- Describe the problem or user impact, the solution at a useful level, and the
  checks actually run. Link related work only when the reference is confirmed.
- Do not claim CI, review, sign-off, or contributor-agreement completion unless
  verified.
- Push, force-push, open, update, or close a remote pull request only when the
  user requests that action and the destination is clear. Follow the project's
  rules for updating a published branch; never overwrite others' work.

Report the selected target, local Git changes, commit or pull-request reference
if created, and any remaining submission step.
