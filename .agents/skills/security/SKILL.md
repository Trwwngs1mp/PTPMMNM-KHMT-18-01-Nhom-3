---
name: open-source-security
description: >-
  Audit security-sensitive changes or code in an open-source repository.
  Use when asked for a security review or when a change materially affects
  authentication, authorization, untrusted input, secrets, or trust boundaries.
---

# Open-source security review

Follow the project's security policy, supported versions, architecture, and
disclosure guidance. Scope the review to the changed code and its relevant
callers; expand the scope when data flow or privilege crosses that boundary.

## Review workflow

1. **Set the scope.** Identify the entry points, sensitive data, privileged
   operations, trust boundaries, and attacker-controlled inputs involved.
   Read the project's security policy and relevant framework or platform
   guidance. Do not assume a framework default without checking the version.
2. **Trace each relevant path.** Follow untrusted data through validation,
   authorization, transformations, and sinks. Examine only applicable risks,
   such as:
   - missing or inconsistent authentication and authorization checks;
   - injection, unsafe rendering, or command construction;
   - path traversal, unsafe uploads, or improper access to files and objects;
   - secret exposure, weak token handling, or unsafe cryptographic use;
   - unsafe deserialization, dynamic evaluation, or insecure defaults;
   - request forgery, server-side request forgery, or resource exhaustion;
   - vulnerable dependency or configuration changes.
3. **Confirm exploit conditions.** A suspicious pattern is not a finding by
   itself. Establish who can reach it, what input or state is required, what
   privilege or data is affected, and whether existing controls prevent the
   impact. Check tests or other evidence when available.
4. **Report or fix within scope.** For an audit, report findings with severity,
   file and line, attacker path, impact, and a minimal mitigation. For an
   implementation task, apply the narrowest fix consistent with project
   architecture and add a focused regression test when practical. Do not widen
   access or suppress a control without a documented reason.
5. **State coverage honestly.** Name the code paths and checks examined. Note
   unavailable evidence or unreviewed surfaces. Do not claim the project is
   secure or compliant based on a limited review.

For focused test design or regression-test guidance, read
[open-source-testing](../open-source-testing/SKILL.md).

If a potential vulnerability requires private coordination or disclosure,
follow the repository's security policy; do not publish exploit details or
contact maintainers unless the user asks you to do so.
