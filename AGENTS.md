---
description: >-
  Always-on Spartan E2E Playwright framework rules, application invariants,
  test isolation guardrails, and Antigravity CLI STLC agent/skill routing.
---

# Spartan E2E Automation — Workspace Rules (`AGENTS.md`)

This repository is a **Playwright + TypeScript Page Object Model (POM)** end-to-end (Web UI + REST API) automation framework for the **Spartan** application, layered with an **Antigravity CLI (`agy`) Agentic STLC** system.

Reference [HANDOFF.md](./HANDOFF.md) for the full DOM sitemap, OpenAPI schema details, and historical baseline.

---

## 1. Repository Architecture

| Path | Responsibility |
| :--- | :--- |
| `pages/` | Page Objects (`base.page.ts`, `home.page.ts`, `spartans-list.page.ts`, `add-spartan.page.ts`, `view-spartan.page.ts`, `edit-spartan.page.ts`) |
| `tests/api/` | REST API contract, CRUD, search, and validation specs (`*.api.spec.ts`) |
| `tests/ui/` | Web UI navigation, CRUD, form validation, and filtering specs (`*.ui.spec.ts`) |
| `tests/e2e/` | Cross-layer UI ↔ API lifecycle specs (`*.e2e.spec.ts`) |
| `fixtures/spartan.fixtures.ts` | Custom Playwright `test`/`expect` injecting POMs, `spartanApi`, `seedSpartan`, and `trackSpartan` auto-cleanup |
| `utilities/` | `env.ts` (typed `.env`), `data-generator.ts` (`DataGenerator`), `spartan-api-client.ts` (`SpartanApiClient`) |
| `types/spartan.types.ts` | Shared `ApiGender`, `UiGender`, `Spartan`, `ResponseWrapper<T>`, `ExceptionWrapper`, `UiSpartanRow` |
| `global-setup.ts` | Render cold-start warmup polling `GET /api/v2/hello` |
| `playwright.config.ts` | Multi-project config (`api`, `ui`, `e2e`) with list, HTML, and JSON (`test-results/results.json`) reporters |
| `.agents/agents/` | Custom STLC agents & subagents (`stlc-orchestrator`, `contract-auditor`, `test-planner`, `test-author`, `qa-reviewer`, `test-runner-triage`) |
| `.agents/skills/` | Progressive-disclosure STLC skills & Node.js `.mjs` helper scripts |

---

## 2. Spartan Application Invariants & Known Quirks

Always honor these observed live-app behaviors:

1. **Dual Surface, No Auth:**
   - Web UI: `/web/v2/home`, `/web/v2/spartans`, `/web/v2/spartans/add`, `/web/v2/spartans/{id}`, `/web/v2/spartans/edit/{id}`, `/web/v2/spartans/delete/{id}`.
   - REST API: `/api/v2/hello`, `/api/v2/spartans`, `/api/v2/spartans/{id}`, `/api/v2/spartans/search` (8 endpoints; OpenAPI at `/v3/api-docs`).
   - Authentication: None (`nonsecure`).
2. **UI vs. API Gender Casing Mismatch:**
   - UI Add/Edit selects, table cells (`#myTable`), and View read-only inputs use **UPPERCASE**: `'MALE' | 'FEMALE'` (`UiGender`).
   - REST API (`/api/v2/...`) and the Web Data filter `<select id="gender">` use **TitleCase**: `'Male' | 'Female'` (`ApiGender`).
   - Always convert explicitly via `DataGenerator.toUiGender()` and `DataGenerator.toApiGender()`.
3. **OpenAPI `ResponseWrapper.data` Shape:**
   - Live `GET /api/v2/spartans` and `GET /api/v2/spartans/search` return `data` directly as `Spartan[]` (not wrapped in `spartanList`).
4. **Web Data `#name` Filter Accessible Name:**
   - `<input id="name" aria-label="name contains">` overrides `<label for="name">Name:</label>`. Locate with `getByRole('textbox', { name: 'name contains' })`, never `getByLabel('Name:')`.
5. **Non-Deterministic Validation Error Order:**
   - Empty form submission on `/web/v2/spartans/add` renders 3 `.invalid-feedback li` messages in non-deterministic order. Assert unordered containment (`toHaveCount(3)` + `expect.arrayContaining(...)`).
6. **API Gender Validation Nuance:**
   - `gender: null` triggers HTTP `400 BAD_REQUEST` with `validationExceptions`.
   - An unrecognized enum string (e.g., `"Unknown"`) triggers a Jackson deserialization error returned as HTTP `500`.
7. **Render Cold Starts & Empty-State JS Error:**
   - The shared public Render instance sleeps when idle (`global-setup.ts` and `npm run stlc:health` warm it up).
   - Empty-state `/web/v2/spartans` throws a harmless `filterTableButton()` `TypeError` on `window.onload`; do not fail tests on that known console error.
8. **Delete Flow:**
   - Clicking `#delete_spartan_{id}` performs an immediate `GET /web/v2/spartans/delete/{id}` → `302` redirect with **no** confirmation dialog or flash banner.

---

## 3. Non-Negotiable Playwright & Test Isolation Rules

- **Fixtures Only:** All specs MUST import `{ expect, test }` from `../../fixtures/spartan.fixtures`, never directly from `@playwright/test`.
- **Shared Public DB Isolation:**
  - NEVER hard-code expected total row counts or fixed Spartan IDs.
  - ALWAYS generate unique `Sp<6-alnum>` names and valid `10`–`13` digit phones via `DataGenerator`.
  - ALWAYS clean up every record created in tests: use `seedSpartan()` for API-seeded records and call `trackSpartan(id)` immediately after UI or raw API creation.
  - NEVER delete Spartan records whose names do **not** match the test prefix `/^Sp[A-Za-z0-9]{6}\b/`.
- **POM Encapsulation & Locators:**
  - Keep page locators and user actions inside `pages/*.ts`; avoid raw CSS/XPath selectors inside `tests/`.
  - Prefer Playwright-standard locators (`getByRole`, `getByLabel`, `getByAltText`); use verified IDs (`#myTable`, `#view_spartan_{id}`, `#edit_spartan_{id}`, `#delete_spartan_{id}`, `#total`, `#total_up_count`, `#caption`) for icon-only actions and status counters.
  - NEVER use `page.waitForTimeout()` — use web-first assertions (`await expect(...).toBeVisible()`, `toHaveURL()`, `toHaveText()`).
- **TypeScript Hygiene:**
  - Strict TypeScript (`tsc --noEmit`). Avoid `any`; reuse types from `types/spartan.types.ts`.

---

## 4. Standard Commands

- `npm run typecheck` — Strict TypeScript verification (`tsc --noEmit`)
- `npm test` — Run all projects (`api`, `ui`, `e2e`)
- `npm run test:api` | `npm run test:ui` | `npm run test:e2e` — Run a single test layer
- `npm run stlc:health` — Warm up and verify live Spartan `/api/v2/hello`
- `npm run stlc:audit` — Diff live `/v3/api-docs` against the baseline contract
- `npm run stlc:triage` — Summarize `test-results/results.json` failures, flakes, and artifacts
- `npm run stlc:cleanup` — Dry-run scan for orphaned `Sp*` test records (`stlc:cleanup:apply` to delete)

---

## 5. Agentic STLC Delegation Map

When executing full or partial test automation lifecycle work in Antigravity CLI:

| STLC Stage | Agent (`invoke_subagent` / `agy --agent`) | Primary Skill | Purpose |
| :--- | :--- | :--- | :--- |
| **End-to-End (Stages 1–6)** | `stlc-orchestrator` *(or default agent)* | `test-automation-lifecycle` | Orchestrates all 6 stages from Audit through PR creation |
| **Stage 1: Audit** | `contract-auditor` | `spartan-contract-audit` | Read-only live OpenAPI & health drift audit |
| **Stage 2: Plan** | `test-planner` | `test-automation-lifecycle` | Coverage gap analysis & structured test plan design |
| **Stage 3: Author** | `test-author` | `spartan-test-authoring` | Implements/updates POMs, API client, fixtures, and specs |
| **Stage 4: Review** | `qa-reviewer` | `spartan-test-authoring` | Read-only QA code review & Playwright guardrail gate |
| **Stage 5: Execute & Triage** | `test-runner-triage` | `spartan-test-runner`, `spartan-failure-triage` | Runs suites, parses failures, classifies root cause, verifies 0 `Sp*` leftovers |
| **Stage 6: Commit & PR** | `stlc-orchestrator` *(or default agent)* | `test-automation-lifecycle` | Branch/diff verification, conventional commit, push, and `gh pr create` |
