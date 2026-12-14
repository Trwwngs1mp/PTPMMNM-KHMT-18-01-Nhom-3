---
name: backend-fastapi
description: >-
  Implement or review backend changes in a project that uses FastAPI. Use for
  routes, dependencies, request and response models, middleware, background
  work, or API behavior; verify guidance against the project's pinned version.
---

# FastAPI backend workflow

Use this skill only when the target project actually uses FastAPI. Follow the
project's architecture, installed FastAPI and validation-library versions, and
API compatibility policy; do not introduce a new backend architecture for one
endpoint.

## Workflow

1. Inspect the app entry point, router layout, dependency patterns, request and
   response models, exception handlers, middleware, lifespan setup, and tests
   relevant to the change. Check dependency pins and project API documentation.
2. Define the HTTP contract: method and path, authentication and authorization,
   accepted inputs, validation errors, response model, status codes, and
   compatibility expectations. Preserve existing contracts unless the task
   permits changing them.
3. Implement at the layer used by neighboring routes. Keep shared concerns in
   existing dependencies or services, enforce authorization for the specific
   resource, and use the project's established sync or async style. Avoid
   blocking work inside async request paths unless the project's design handles
   it safely.
4. Trace untrusted inputs to database, file, template, subprocess, and outbound
   network operations. Read [database](../database/SKILL.md) for persistence
   changes and [open-source-security](../open-source-security/SKILL.md) when
   security boundaries or sensitive data are affected.
5. Test the route through the project's existing test client and fixtures.
   Cover successful behavior, validation and error responses, authorization,
   and relevant async or dependency overrides without replacing the behavior
   under test with mocks.
6. Update API documentation or examples when the public contract changes. Run
   the relevant checks from [open-source-testing](../open-source-testing/SKILL.md)
   and report exact outcomes.

Do not assume a particular FastAPI, Pydantic, ASGI server, or Python version.
Confirm the API available in the project's locked dependencies before using it.
