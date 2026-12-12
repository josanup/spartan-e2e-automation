---
name: spartan-contract-audit
description: >-
  Audits the live Spartan OpenAPI 3.0 specification (/v3/api-docs) against the
  framework's baseline contract, types/spartan.types.ts, and
  utilities/spartan-api-client.ts to detect breaking or additive API drift.
---

# Spartan Contract Audit (`spartan-contract-audit`)

Use this skill during Stage 1 of `test-automation-lifecycle` or whenever API tests fail unexpectedly.

## Steps

1. **Verify live environment health first:**
   ```powershell
   node .agents/skills/spartan-test-runner/scripts/check-health.mjs
   ```

2. **Run the deterministic OpenAPI diff script:**
   ```powershell
   node .agents/skills/spartan-contract-audit/scripts/audit-openapi.mjs
   ```
   - Compares live `${BASE_URL}/v3/api-docs` against [openapi-baseline.json](./references/openapi-baseline.json).
   - Outputs structured JSON detailing:
     - `addedEndpoints` / `removedEndpoints`
     - `changedResponses` (HTTP status codes or query/path parameters)
     - `changedSchemas` (required fields, enums, patterns, or properties in `SpartanDTO`, `SpartanPartialUpdateDTO`, `ResponseWrapper`, `ExceptionWrapper`)

3. **Cross-check findings against framework code:**
   - `types/spartan.types.ts`
   - `utilities/spartan-api-client.ts`
   - `HANDOFF.md`

4. **Known Intentional Discrepancy (`DOC_MISMATCH`):**
   - OpenAPI `ResponseWrapper.data` models `oneOf: [SpartanDTO, SpartanDTOList]`, whereas live `GET /api/v2/spartans` and `GET /api/v2/spartans/search` return a flat JSON array `Spartan[]`. Treat this as a known `DOC_MISMATCH`, not a breaking change.

5. **Updating the baseline (only after intentional API changes are verified):**
   ```powershell
   node .agents/skills/spartan-contract-audit/scripts/audit-openapi.mjs --update-baseline
   ```
