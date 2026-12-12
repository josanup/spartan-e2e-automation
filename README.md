# Spartan E2E Automation Framework (Playwright + TypeScript)

Playwright + TypeScript Page Object Model (POM) automation framework covering both the **Spartan Web UI** (`/web/v2/...`) and **Spartan REST API** (`/api/v2/...`).

## Project Structure

```text
spartan-e2e-automation/
├── pages/                          # Page Object classes (locators & user actions)
│   ├── base.page.ts
│   ├── home.page.ts
│   ├── spartans-list.page.ts
│   ├── add-spartan.page.ts
│   ├── view-spartan.page.ts
│   └── edit-spartan.page.ts
├── tests/                          # Test specs organized by layer
│   ├── api/                        # REST API contract, CRUD, search & validation tests
│   ├── ui/                         # Web UI navigation, CRUD, validation & filter tests
│   └── e2e/                        # Cross-layer UI <-> API lifecycle tests
├── utilities/                      # Shared configuration, Faker data generator & API client
│   ├── env.ts
│   ├── data-generator.ts
│   └── spartan-api-client.ts
├── fixtures/                       # Custom Playwright fixtures (POMs + auto-cleanup)
│   └── spartan.fixtures.ts
├── types/                          # TypeScript DTO & UI row interfaces
│   └── spartan.types.ts
├── global-setup.ts                 # Render warmup polling GET /api/v2/hello
├── playwright.config.ts            # Playwright multi-project config (api, ui, e2e)
├── tsconfig.json
├── .env.example
└── .env                            # Local environment config (git-ignored)
```

## Setup

1. Copy `.env.example` to `.env` (already provided for local runs) and adjust if needed:
   ```env
   BASE_URL=https://spartan-app-new-nonsecure.onrender.com
   API_BASE_PATH=/api/v2
   WEB_BASE_PATH=/web/v2
   HEADLESS=true
   WORKERS=2
   WARMUP_TIMEOUT_MS=60000
   ```
2. Install dependencies (and Chromium if not already installed):
   ```bash
   npm install
   npx playwright install chromium
   ```

## Running Tests

- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm test` — Run all projects (`api`, `ui`, `e2e`)
- `npm run test:api` — Run API specs only
- `npm run test:ui` — Run UI specs only
- `npm run test:e2e` — Run cross-layer E2E specs only
- `npm run test:headed` — Run with visible browser
- `npm run test:report` — Open HTML report

## Framework Highlights

- **Playwright-Standard Locators:** Uses `getByRole`, `getByLabel`, and `getByAltText` wherever accessible labels/roles exist, and stable element IDs (`#view_spartan_{id}`, `#edit_spartan_{id}`, `#delete_spartan_{id}`, `#myTable`) for icon-only controls and dynamic rows.
- **Test Isolation & Guaranteed Cleanup:** `@faker-js/faker` generates unique prefixed names and valid 10–13 digit phones; `seedSpartan` and `trackSpartan` fixtures automatically delete created IDs in `afterEach` teardown.
- **Cold-Start Resilience:** `global-setup.ts` polls `GET /api/v2/hello` until the Render instance responds `200 "Hello World!"`.

---

## Agentic STLC Automation (`agy` / Antigravity CLI)

This repository includes an always-on rules file (`AGENTS.md`), **6 specialized STLC agents** (`.agents/agents/`), **5 progressive-disclosure skills** (`.agents/skills/`), and a **TypeScript `Stop` quality hook** (`.agents/hooks.json`) that automate the end-to-end Software Testing Lifecycle from **Stage 1 (Contract Audit)** through **Stage 6 (Branching, Commit & PR Creation)**.

### STLC Subagents & Skills

| Stage | Agent (`agy --agent <name>`) | Primary Skill | Role |
| :--- | :--- | :--- | :--- |
| **End-to-End (1–6)** | `stlc-orchestrator` *(or default `agy`)* | `test-automation-lifecycle` | Master orchestrator from Audit through PR creation |
| **Stage 1** | `contract-auditor` | `spartan-contract-audit` | Live `/api/v2/hello` health & `/v3/api-docs` OpenAPI drift audit |
| **Stage 2** | `test-planner` | `test-automation-lifecycle` | Coverage gap analysis & structured Test Plan |
| **Stage 3** | `test-author` | `spartan-test-authoring` | POM, API client, fixture & spec implementation |
| **Stage 4** | `qa-reviewer` | `spartan-test-authoring` | Read-only Playwright & isolation quality review gate |
| **Stage 5** | `test-runner-triage` | `spartan-test-runner`, `spartan-failure-triage` | Execution, JSON triage & `Sp*` database cleanup verification |
| **Stage 6** | `stlc-orchestrator` *(or default `agy`)* | `test-automation-lifecycle` | Feature branch, conventional commit, push & `gh pr create` |

### Quickstart Commands

```bash
# List discovered custom STLC agents in this workspace
agy agents

# Run the full 6-stage lifecycle (Audit -> Plan -> Author -> Review -> Execute -> PR)
agy --agent stlc-orchestrator
# Or inside a default `agy` session, ask it to run the `test-automation-lifecycle` skill:
agy -i "Use the test-automation-lifecycle skill to add negative UI validation coverage for Edit Spartan and open a PR."

# Run an individual STLC specialist directly (interactive or headless -p)
agy --agent contract-auditor -p "Audit the live Spartan OpenAPI contract against our baseline."
agy --agent test-runner-triage -p "Run npm test, triage any failures, and verify zero Sp* leftovers."
```

### STLC Helper Scripts (`npm run stlc:*`)

- `npm run stlc:health` — Poll `GET /api/v2/hello` to warm up Render and check latency
- `npm run stlc:audit` — Diff live `/v3/api-docs` against `.agents/skills/spartan-contract-audit/references/openapi-baseline.json`
- `npm run stlc:triage` — Parse `test-results/results.json` into a clean failure/flake/artifact summary
- `npm run stlc:cleanup` — Dry-run scan for orphaned `Sp*` test records (`npm run stlc:cleanup:apply` to delete)
- `npm run stlc:pr-check` — Verify Git branch, remote, clean working tree, and `gh` CLI readiness before Stage 6 PR creation
