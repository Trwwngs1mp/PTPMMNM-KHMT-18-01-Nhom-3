---
name: frontend-react
description: >-
  Implement or review frontend changes in a project that uses React. Use for
  components, state, routing, rendering, and React tests; follow the project's
  pinned React version and frontend architecture.
---

# React frontend workflow

Use this skill only when the repository uses React. Inspect the installed React
version, language, bundler or framework, routing, state management, component
library, and test setup. Do not assume Next.js, server components, or a
particular styling system.

## Workflow

1. Find the existing feature boundary and reuse its component, state, data
   fetching, and styling patterns. Check whether a shared component or design
   token already covers the need before adding a dependency or one-off style.
2. Model UI states explicitly: loading, empty, success, error, and disabled
   states where relevant. Keep derived values derived, use effects for actual
   synchronization with external systems, and clean up subscriptions and async
   work according to the project's patterns.
3. Keep components focused and accessible. Use semantic elements, labels,
   keyboard-operable interactions, visible focus, and meaningful status
   announcements where needed. Preserve existing responsive and localization
   behavior.
4. For a user-flow, visual hierarchy, or interaction-design change, also read
   [ui-ux-design](../ui-ux-design/SKILL.md). For data access or API changes,
   follow the project's contract and read
   [backend-fastapi](../backend-fastapi/SKILL.md) only if it uses FastAPI.
5. Test visible behavior with the project's React test tools. Prefer assertions
   on rendered output and user interactions; cover relevant loading, error,
   and permission states. Follow
   [open-source-testing](../open-source-testing/SKILL.md) for test scope.
6. Check type, lint, build, and browser support requirements documented by the
   project. Report the commands and outcomes without claiming an unrun check.
