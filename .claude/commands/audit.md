Run a full dependency security audit, fix vulnerabilities, and verify nothing broke.

Steps:

1. Run `npm audit` and review the output. Summarize the number and severity of vulnerabilities found.
2. If vulnerabilities are found, run `npm audit fix` to apply safe fixes.
3. If `npm audit fix` reports remaining vulnerabilities, run `npm audit` again and report which ones could not be auto-fixed (these may require `--force` or manual intervention — do NOT run `--force` without user approval).
4. Run `npm test` to verify all tests still pass after the fixes.
5. Report a final summary: vulnerabilities before, vulnerabilities after, and test results.
