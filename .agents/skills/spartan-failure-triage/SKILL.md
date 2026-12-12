---
name: spartan-failure-triage
description: >-
  Structured Playwright failure triage workflow and JSON report parser for the
  Spartan framework. Use whenever Playwright tests fail or flake to parse
  test-results/results.json, inspect traces/screenshots, classify root causes,
  and recommend exact remediation steps.
---

# Spartan Failure Triage (`spartan-failure-triage`)

Use this skill after any failing or flaky Playwright run to produce an evidence-backed root cause classification without wasting tokens scanning raw `results.json`.

## Steps

1. **Parse Playwright's JSON report:**
   ```powershell
   node .agents/skills/spartan-failure-triage/scripts/parse-results.mjs
   ```
   (Optionally pass a custom JSON path as the first argument.)

2. **Inspect failure artifacts & source context:**
   - For each failing test reported by `parse-results.mjs`, read the failing spec file and corresponding POM (`pages/*.ts`) or API client (`utilities/spartan-api-client.ts`).
   - If a screenshot path is listed in `attachments`, inspect it with `read_file` when diagnosing UI locator/layout failures.
   - Cross-check known Spartan quirks in `AGENTS.md` (e.g., `MALE` vs `Male` casing, `#name` `aria-label="name contains"`, non-deterministic Bean Validation order, `gender: null` 400 vs invalid enum 500, empty-state JS error).

3. **Classify every failure into exactly one root cause:**
   - **`APP_DEFECT`**: Live Spartan UI or REST API returns wrong status, wrong payload, broken redirect, or missing DOM behavior despite valid request/locator. Verify by probing the endpoint or reviewing live contract via `spartan-contract-audit`. **Never weaken test assertions to hide an app defect.**
   - **`TEST_OR_LOCATOR_DRIFT`**: Outdated locator, wrong assertion order, missing wait/web-first assertion, or spec logic bug. Provide exact file path, line, and fix for `test-author`.
   - **`SHARED_DB_COLLISION`**: External concurrent user modified/cleared data on the shared Render instance or a test failed to isolate its data with `DataGenerator`.
   - **`INFRA_COLD_START_FLAKE`**: Network timeout, `502`/`503`, DNS failure, or cold-start latency. Verify with `check-health.mjs`.

4. **Check for orphaned test data** created before the test aborted:
   ```powershell
   node .agents/skills/spartan-test-runner/scripts/cleanup-spartans.mjs
   ```
   Clean up any `Sp*` leftovers with `--apply` before re-running.
