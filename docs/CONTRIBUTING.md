# Contributing Guide

To maintain code quality, prevent broken builds, and keep pull requests moving smoothly, all contributors must follow the guidelines below.

## Issue-First and Project Workflow

1. **Check the Project Board:** Pick a task from the backlog or ready column on the project board.
2. **Assign yourself:** Claim the issue and move it to an in-progress state before starting work.
3. **Start from an issue:** Every change should trace back to a tracked issue.
4. **Branch naming convention:** Branch off `develop` using the format enforced by the **PR Policy** workflow:
   - Pattern: `<type>/<issue-number>-<short-description>`
   - Allowed types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `ci`
   - Examples: `feat/93-health-status-backups`, `fix/22-auth-bug-crash`, `docs/41-dr-runbook`
5. **Track issues, not PRs:** Keep task status on the issue rather than creating duplicate cards for pull requests.

## Commit Message Standard

Use Conventional Commits:

`<type>(optional scope): <short description in present tense>`

- Example: `feat(backups): add pre-flight archive verification`

## Mandatory Testing and GitHub Actions CI

- **Write tests for changes:** Add unit or integration tests for new logic, endpoints, or regressions.
- **Automated checks:** Pull requests targeting `develop` run automated checks, including the **PR Policy** workflow on `opened`, `edited`, `synchronize`, and `reopened` events.
- **Verify locally first:** Run your local test and lint checks before pushing so failures are caught early.

## Pull Requests and Merging

1. **Target branch:** Open pull requests against `develop` (not `main`).
2. **PR Policy check (`check-pr-policy`):** Automated validation enforces:
   - **Branch name:** Must match `<type>/<id>-<desc>` with lowercase alphanumeric characters and hyphens.
   - **Linked issue in PR body:** Must include a keyword followed by an issue number, such as `Closes #123`, `Fixes #123`, `Resolves #123`, or `Related to #123`.
3. **Peer review:** Get at least one approved review before merging.
4. **Required status checks:** All required workflow checks must pass before merging into `develop`.

## Code Conventions

- **Language:** Prefer strict TypeScript and avoid `any` unless unavoidable.
- **Naming:** Use `camelCase` for variables and functions, `PascalCase` for classes/types/components, and consistent file naming within each package.
- **Formatting:** Match the repository formatter and linter rules before requesting review.
- **Cleanliness:** Remove dead code, leftover debug statements, and unrelated edits before opening a PR.
- **Modularity:** Keep functions and components focused on a single responsibility.
