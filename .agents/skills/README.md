# Open-source development skills

A portable set of skills for AI agents working in open-source repositories.
Each skill has one focused responsibility and follows the target project's
own contribution and engineering rules.

## Skills

| Skill | Use it for |
| --- | --- |
| `open-source-development` | Implementing a feature, bug fix, or maintenance change |
| `open-source-git` | Choosing a branch target, preparing commits, or preparing a pull request |
| `open-source-review` | Reviewing a diff, commit, or pull request |
| `open-source-security` | Security audits or security-sensitive changes |
| `backend-fastapi` | Backend changes in a project that uses FastAPI |
| `data-analysis` | Exploring data, computing metrics, or preparing analysis |
| `database` | Schema, query, migration, or database-performance work |
| `frontend-react` | Frontend changes in a project that uses React |
| `ui-ux-design` | User flows, interface layout, interaction, or accessibility design |
| `open-source-testing` | Test strategy, regression tests, or verification workflows |

The skills link to one another, so install the full set. Stack-specific skills
activate only when the repository uses that stack. For Codex, copy all skill
folders into `.agents/skills/` at the root of the target project. For Claude
Code, use `.claude/skills/` instead.

## Install with PowerShell

Run from the root of the target project:

```powershell
New-Item -ItemType Directory -Force .agents\skills | Out-Null
Copy-Item -Path 'D:\path\to\open-source-skills\*' `
  -Destination '.agents\skills' -Recurse -Force
```

Start a new agent session after installation. Invoke a skill by name when you
want to select it directly, or describe the task and let the agent select the
matching skill from its description.
