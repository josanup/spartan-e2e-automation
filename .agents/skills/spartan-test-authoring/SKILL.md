---
name: spartan-test-authoring
description: >-
  Playwright + TypeScript authoring and review conventions for the Spartan E2E
  framework. Use when adding or updating Page Objects (pages/*.ts), API client
  methods, fixtures, TypeScript types, or API/UI/E2E test specs.
---

# Spartan Test Authoring (`spartan-test-authoring`)

Use this skill whenever implementing or modifying Page Objects, API helpers, fixtures, or specs in `spartan-e2e-automation`. Refer to [spec-patterns.md](./examples/spec-patterns.md) for copy-ready conventions.

## Authoring Checklist

1. **Choose the right layer & file:**
   - API contract/CRUD/validation → `tests/api/*.api.spec.ts`
   - Web UI behavior/forms/filtering → `tests/ui/*.ui.spec.ts`
   - Cross-layer UI ↔ API lifecycle → `tests/e2e/*.e2e.spec.ts`
   - Page locators & actions → `pages/*.page.ts` (extending `BasePage`)
   - API endpoints → `utilities/spartan-api-client.ts`
   - Shared DTOs → `types/spartan.types.ts`

2. **Follow Spartan POM & Fixture Rules:**
   - Always import `{ expect, test }` from `../../fixtures/spartan.fixtures`.
   - Inject POMs (`homePage`, `spartansListPage`, `addSpartanPage`, `viewSpartanPage`, `editSpartanPage`), `spartanApi`, `seedSpartan`, and `trackSpartan` from the fixture argument.
   - Generate unique test data via `DataGenerator` (`Sp<6-alnum>` names, `10`–`13` digit phones, or `generateTooShortPhone()` / `generateTooLongPhone()` / `generateNonNumericPhone()`).
   - Call `trackSpartan(id)` **immediately** after creating a Spartan via UI or `spartanApi.createSpartan()` — before running assertions that could fail and skip teardown.
   - Convert gender explicitly across UI (`'MALE' | 'FEMALE'`) and API (`'Male' | 'Female'`) via `DataGenerator.toUiGender()` / `DataGenerator.toApiGender()`.

3. **Respect Spartan Quirks:**
   - Locate Web Data `#name` filter with `getByRole('textbox', { name: 'name contains' })` (already encapsulated in `SpartansListPage.nameFilterInput`).
   - Assert Bean Validation multi-error lists with unordered containment (`toHaveCount(N)` + `expect.arrayContaining(...)`).
   - Never use `page.waitForTimeout()`; use Playwright web-first assertions.
   - Never assert hard-coded total table counts or static IDs.

4. **Mandatory Self-Verification:**
   - `npm run typecheck` → must exit `0`
   - `npx playwright test <path-to-spec>` → must pass
   - `node .agents/skills/spartan-test-runner/scripts/cleanup-spartans.mjs` → `orphanedCount: 0`
