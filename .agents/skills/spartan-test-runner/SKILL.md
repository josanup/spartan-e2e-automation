---
name: spartan-test-runner
description: >-
  Runbook and helper scripts for executing Spartan Playwright suites (api, ui,
  e2e, or targeted specs) with Render cold-start warmup and post-run database
  cleanup verification for orphaned Sp* test records.
---

# Spartan Test Runner (`spartan-test-runner`)

Use this skill whenever executing Playwright tests against the Spartan application or verifying test environment/database hygiene.

## Steps

1. **Warm up & check environment health** (handles Render cold starts):
   ```powershell
   node .agents/skills/spartan-test-runner/scripts/check-health.mjs
   ```
   Confirm `"ok": true` and HTTP `200` (`"Hello World!"`).

2. **Execute the requested Playwright scope:**
   - Full regression (all 3 projects): `npm test`
   - API only: `npm run test:api`
   - UI only: `npm run test:ui`
   - E2E only: `npm run test:e2e`
   - Single spec or grep filter:
     `npx playwright test tests/ui/spartan-crud.ui.spec.ts`
     `npx playwright test --grep "Edit"`
   - Notice `playwright.config.ts` automatically writes JSON output to `test-results/results.json` and HTML output to `playwright-report/`.

3. **Verify zero orphaned test records in the shared Render DB:**
   ```powershell
   node .agents/skills/spartan-test-runner/scripts/cleanup-spartans.mjs
   ```
   - This runs in **dry-run** mode by default and strictly matches `DataGenerator` names (`/ ^Sp[A-Za-z0-9]{6}\b /`).
   - If `orphanedCount > 0` (e.g., after an interrupted or failed test run), remove **only** those orphaned `Sp*` records:
     ```powershell
     node .agents/skills/spartan-test-runner/scripts/cleanup-spartans.mjs --apply
     ```
   - Re-run the dry-run check to confirm `orphanedCount: 0`.

4. **If any test failed or flaked**, activate the `spartan-failure-triage` skill (`node .agents/skills/spartan-failure-triage/scripts/parse-results.mjs`).
