---
name: ui-ux-design
description: >-
  Design or improve user flows, screens, interaction patterns, or accessibility
  in an open-source product. Use when the task changes how users understand or
  operate the interface; follow the project's existing design system.
---

# UI and UX design workflow

Start from the user's task and the existing product. Preserve established
navigation, visual language, accessibility, and content patterns unless the
request calls for changing them.

## Workflow

1. Identify the user, their goal, the context in which the interface is used,
   and the evidence or requirements supplied with the task. Inspect neighboring
   screens, design tokens, shared components, and existing user research when
   available.
2. Map the interaction from entry to completion. Include the states that
   affect decisions: loading, empty, validation, error, success, disabled, and
   permission-limited states where applicable.
3. Resolve the hierarchy and interaction before polishing visuals. Use clear
   labels and feedback, predictable controls, and the smallest number of steps
   that meets the user need. Keep copy specific to the action and consequence.
4. Check responsive layouts, keyboard operation, focus visibility, semantic
   structure, contrast, and screen-reader feedback. Do not rely on color,
   hover, or animation alone to communicate state.
5. Reuse the project's design system and components. If implementation is
   requested and the project uses React, pair this skill with
   [frontend-react](../frontend-react/SKILL.md). Keep the design consistent
   with the project's supported browsers and localization needs.
6. Validate with the project's UI tests or reviewable screenshots/prototypes
   when available. Report design assumptions and unresolved product decisions.

Ask for clarification only when a choice about user goals, workflow, or product
behavior would materially change the design; otherwise state the assumption and
follow the established interface patterns.
