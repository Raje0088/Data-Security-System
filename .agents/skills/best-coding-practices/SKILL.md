---
name: best-coding-practices
description: >-
  Enforces clean, maintainable, and secure coding standards for this repository.
  Use this skill when writing new features, refactoring existing modules, or
  reviewing code across the Node/Express backend and React/Vite frontend.
---

# Best Coding Practices

Follow these standards whenever creating, modifying, or reviewing code in this workspace.

## Core Principles

1. **Single Responsibility & Small Functions**: Keep functions focused on one task with shallow nesting and early returns. Extract helper functions when a block grows large or handles distinct concerns.
2. **No Duplicated Logic (DRY)**: If two blocks share non-trivial logic, extract a shared helper or parameterize the differences. Reuse existing utilities in `backend/utils/` and shared frontend helpers/slices before creating new ones.
3. **Explicit Error Handling**: Never swallow errors silently. Validate inputs at API/component boundaries, return meaningful HTTP status codes and safe error messages, and never expose internal stack traces or secrets to clients.
4. **Security Hygiene**:
   - Never hardcode credentials, tokens, or `.env` values.
   - Always enforce authentication and permission checks on protected routes and socket events.
   - Sanitize user-supplied inputs used in database queries, file paths, or dynamic expressions.
5. **Preserve Unrelated Code**: Keep changes scoped to the task. Preserve existing comments, docstrings, and unrelated behavior unless refactoring them is part of the request.

## Stack-Specific References

Load only the reference relevant to the area you are working in:

- **Backend (Node.js, Express 5, Mongoose, Redis, Socket.IO)**: [Backend Practices](./references/backend-practices.md)
- **Frontend (React 19, Vite, Redux Toolkit, Tailwind/CoreUI, ESLint)**: [Frontend Practices](./references/frontend-practices.md)

## Verification Checklist

Before finishing a code change:

1. **Frontend changes**: Run `npm run lint` and `npm run build` inside `frontend/` to catch ESLint errors, hook rule violations, and bundling issues.
2. **Backend changes**: Verify modified files parse cleanly (`node -c <file>`) and test affected endpoints/jobs where applicable.
3. **Diff review**: Check that no debug logs, unused imports, or hardcoded secrets remain.
