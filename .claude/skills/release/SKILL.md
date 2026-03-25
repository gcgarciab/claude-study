---
name: "release"
description: "Resilient commit pipeline that runs audit, tests, lint, generates commit message, and reports results. Use when ready to commit changes, shipping code, or running /release. Tracks progress across steps so it can resume without re-running completed phases."
---

# Release

A resilient, resumable commit pipeline. Each phase runs in order; failures are captured and reported but do NOT stop the pipeline. Progress is tracked so re-running skips completed phases.

## Pipeline Phases

```
/release
  1. Audit     → npm audit (report vulnerabilities, attempt safe fix)
  2. Lint      → npm run lint (report issues)
  3. Tests     → npm test --run (report pass/fail, capture failures)
  4. Commit    → analyze changes, generate message, commit
  5. Report    → summary of everything above
```

## Execution Rules

### Phase Tracking

Use TodoWrite to track each phase. Mark phases complete as they finish. If the user runs `/release` again mid-pipeline, check todos and skip already-completed phases.

### Resilience: Do NOT Stop on Failure

- If audit finds vulnerabilities: attempt `npm audit fix`, log results, **continue**.
- If lint finds errors: log them, **continue**.
- If tests fail: log which tests failed and why, **continue**.
- If ALL of audit+lint+tests failed: **stop before commit** and present the full report. Do not commit broken code.
- If only some phases have warnings/non-critical issues: proceed to commit but include issues in the report.

### Phase Details

#### Phase 1: Audit
```bash
npm audit 2>&1
```
- Parse output for vulnerability count and severity breakdown (critical/high/moderate/low).
- If vulnerabilities found, run `npm audit fix` (never `--force` without user approval).
- Run `npm audit` again to capture remaining issues.
- Log: vulnerabilities before, after fix attempt, remaining.

#### Phase 2: Lint
```bash
npm run lint 2>&1
```
- Capture any ESLint errors or warnings.
- Log: error count, warning count, affected files.

#### Phase 3: Tests
```bash
npx vitest run 2>&1
```
- Use `npx vitest run` (not `npm test` which may enter watch mode).
- Capture pass/fail counts and failure details.
- Log: total tests, passed, failed, failure summaries.

#### Phase 4: Commit
**Only execute if at least tests passed.** If tests failed, skip commit and go to report.

1. Run `git status` and `git diff --staged` and `git diff` to understand all changes.
2. Run `git log --oneline -5` to match the repo's commit message style.
3. Analyze the changes and draft a concise commit message (1-2 sentences, focus on "why").
4. Stage relevant files (`git add` specific files, never `-A` — avoid secrets/env files).
5. Create the commit. Do NOT add Co-Authored-By lines.
6. Run `git status` to verify success.

#### Phase 5: Report

Present a clear summary table:

```
## Release Report

| Phase   | Status | Details                          |
|---------|--------|----------------------------------|
| Audit   | ...    | X vulnerabilities (Y fixed)      |
| Lint    | ...    | X errors, Y warnings             |
| Tests   | ...    | X passed, Y failed               |
| Commit  | ...    | [commit hash] [message summary]  |

### Issues Found
[List any problems detected, grouped by phase]

### Files Changed
[List of files in the commit]
```

Use checkmark/cross indicators for status. Keep it scannable.

## Important

- ALWAYS run phases in parallel where possible (audit + lint can run together, tests after).
- NEVER commit if tests failed.
- NEVER use `--force` flags without explicit user approval.
- NEVER commit .env files or secrets.
- The user's commit style and conventions come from `git log` — match them.
- Read CLAUDE.md for project-specific test/build/lint commands before using defaults.
