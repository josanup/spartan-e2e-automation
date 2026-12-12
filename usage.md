# First-Time User Guide (`usage.md`)

Welcome to the **Spartan Agentic E2E Automation Framework** — a Playwright + TypeScript Page Object Model (POM) test suite powered by **Antigravity CLI (`agy`)** custom subagents, progressive-disclosure skills, helper scripts, and lifecycle hooks.

> **Visual learner?** Open [`.agents/skills/test-automation-lifecycle/architecture.html`](./.agents/skills/test-automation-lifecycle/architecture.html) in any web browser for interactive flowcharts of all 6 STLC stages, subagent permissions, and the failure triage decision tree.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [First-Time Setup (5 Minutes)](#2-first-time-setup-5-minutes)
3. [Project Structure at a Glance](#3-project-structure-at-a-glance)
4. [Running Your First Full STLC Workflow (Stages 1–6)](#4-running-your-first-full-stlc-workflow-stages-16)
5. [Monitoring & Approving Subagents in Antigravity CLI](#5-monitoring--approving-subagents-in-antigravity-cli)
6. [Running Individual STLC Agents Directly](#6-running-individual-stlc-agents-directly)
7. [Running Playwright & Helper Commands Manually](#7-running-playwright--helper-commands-manually)
8. [Writing or Extending Tests Yourself](#8-writing-or-extending-tests-yourself)
9. [Built-In Safety Nets & Spartan Rules](#9-built-in-safety-nets--spartan-rules)
10. [Troubleshooting Common First-Time Issues](#10-troubleshooting-common-first-time-issues)

---

## 1. Prerequisites

Make sure the following tools are installed on your machine:

| Tool | Recommended Version | Verify With |
| :--- | :--- | :--- |
| **Node.js & npm** | Node `20+` (or `22+`, built-in `fetch`) | `node -v` and `npm -v` |
| **Antigravity CLI (`agy`)** | Latest (`agy login` completed) | `agy --help` |
| **Git** *(required for Stage 6 PRs)* | Any modern version | `git --version` |
| **GitHub CLI (`gh`)** *(required for Stage 6 PRs)* | Latest (`gh auth login` completed) | `gh auth status` |

---

## 2. First-Time Setup (5 Minutes)

Open a terminal in the repository root (`spartan-e2e-automation/`) and run the steps below.

### Step 1: Install Dependencies & Playwright Browser

```bash
npm install
npx playwright install chromium
```

### Step 2: Configure `.env`

Copy `.env.example` to `.env` if `.env` does not already exist:

```powershell
# PowerShell (Windows)
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cp .env.example .env
```

Default `.env` values:

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `BASE_URL` | `https://spartan-app-new-nonsecure.onrender.com` | Target Spartan Web UI + REST API host |
| `API_BASE_PATH` | `/api/v2` | REST API base path |
| `WEB_BASE_PATH` | `/web/v2` | Web UI base path |
| `HEADLESS` | `true` | Set to `false` to watch Chromium run locally |
| `WORKERS` | `2` | Parallel Playwright worker count |
| `WARMUP_TIMEOUT_MS` | `60000` | Max wait (ms) for Render cold-start warmup |

### Step 3: Verify Everything Works

Run these five checks from the repository root:

```bash
# 1. Confirm Antigravity CLI discovers all 6 custom STLC agents
agy agents

# 2. Wake up & verify the live Spartan Render deployment
npm run stlc:health

# 3. Verify live OpenAPI (/v3/api-docs) matches our baseline contract
npm run stlc:audit

# 4. Run strict TypeScript check + full 19-test Playwright baseline
npm run typecheck
npm test

# 5. Confirm 0 orphaned Sp* automation records remain in the shared DB
npm run stlc:cleanup
```

**Expected results:**
- `agy agents` lists: `contract-auditor`, `qa-reviewer`, `stlc-orchestrator`, `test-author`, `test-planner`, `test-runner-triage`.
- `stlc:health` prints `"ok": true, "status": 200, "body": "Hello World!"`.
- `stlc:audit` prints `"ok": true, "verdict": "CLEAN"` across `8` endpoints.
- `npm test` passes all specs (`api`, `ui`, `e2e`).
- `stlc:cleanup` prints `"orphanedCount": 0`.

### Step 4: One-Time Git & GitHub Setup (For Stage 6 Automated PR Creation)

Check whether your workspace is ready for automated Stage 6 PR creation:

```bash
npm run stlc:pr-check
```

If `canCreatePr` is `false`, follow the `blockers` printed by the script. For a brand-new local workspace, initialize Git and connect it to GitHub:

```bash
git init
git branch -M main
git add .
git commit -m "chore: initial Spartan agentic E2E automation framework"
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main

# Ensure GitHub CLI is authenticated
gh auth login
gh auth status
```

Re-run `npm run stlc:pr-check` — `"canCreatePr": true` means Stage 6 can branch, commit, push, and run `gh pr create` automatically. *(Even without Git/remote configured, Stage 6 still completes gracefully by outputting a ready-to-paste commit message and PR draft.)*

---

## 3. Project Structure at a Glance

```text
spartan-e2e-automation/
├── AGENTS.md                        # Always-on rules loaded into every agy session & subagent
├── HANDOFF.md                       # Complete Spartan DOM sitemap & OpenAPI reference
├── usage.md                         # This first-time user guide
├── .agents/
│   ├── agents/                      # 6 custom Antigravity STLC agents (mainAgent + subagent)
│   │   ├── stlc-orchestrator/agent.md
│   │   ├── contract-auditor/agent.md
│   │   ├── test-planner/agent.md
│   │   ├── test-author/agent.md
│   │   ├── qa-reviewer/agent.md
│   │   └── test-runner-triage/agent.md
│   ├── skills/                      # 5 modular STLC skills + Node.js (.mjs) scripts
│   │   ├── test-automation-lifecycle/   # Master Stage 1-6 orchestrator + architecture.html
│   │   ├── spartan-contract-audit/      # Live OpenAPI diff script & baseline
│   │   ├── spartan-test-authoring/      # Authoring checklist & copy-ready patterns
│   │   ├── spartan-test-runner/         # Health warmup & safe Sp* cleanup scripts
│   │   └── spartan-failure-triage/      # results.json parser & triage decision tree
│   ├── hooks.json                   # Lifecycle Stop hook config
│   └── hooks/typecheck-on-stop.mjs  # Runs tsc --noEmit automatically before finishing a turn
├── pages/                           # Playwright Page Object Model classes
├── tests/
│   ├── api/                         # REST API contract, CRUD, search & validation specs
│   ├── ui/                          # Web UI navigation, CRUD, validation & filter specs
│   └── e2e/                         # Cross-layer UI <-> API end-to-end lifecycle specs
├── fixtures/spartan.fixtures.ts     # Custom Playwright test/expect + auto-cleanup fixtures
├── utilities/                       # env.ts, data-generator.ts, spartan-api-client.ts
├── types/spartan.types.ts           # Shared TypeScript DTO & UI row types
├── global-setup.ts                  # Render cold-start warmup hook before Playwright runs
└── playwright.config.ts             # Multi-project config (api, ui, e2e) + JSON/HTML reports
```

---

## 4. Running Your First Full STLC Workflow (Stages 1–6)

The **`test-automation-lifecycle`** skill orchestrates all 6 stages end-to-end:

1. **Stage 1 (`contract-auditor`):** Checks Git/branch readiness, wakes Render, and diffs live `/v3/api-docs` against the baseline.
2. **Stage 2 (`test-planner`):** Audits existing coverage and creates a structured Test Plan (positive, negative, boundary, E2E + cleanup strategy).
3. **Stage 3 (`test-author`):** Implements/updates POMs, API client methods, and specs, verifying `npm run typecheck` + targeted Playwright runs + `0` `Sp*` leftovers.
4. **Stage 4 (`qa-reviewer`):** Read-only Playwright & isolation audit (`APPROVED` or `CHANGES_REQUESTED`, looping back to `test-author` up to 2x).
5. **Stage 5 (`test-runner-triage`):** Runs full regression (`npm test`), parses `test-results/results.json`, triages any failures (self-heals test drift up to 2x, halts on real `APP_DEFECT`), and verifies `0` orphaned `Sp*` records.
6. **Stage 6 (Orchestrator):** Verifies clean diff on a feature branch, commits, pushes, runs `gh pr create` (or outputs a local PR draft), and delivers the final STLC Summary Report.

### Option A: Launch the Dedicated Orchestrator Agent

```bash
agy --agent stlc-orchestrator
```

Then type your QA goal in plain English:

> *"Add UI negative validation tests for editing a Spartan with an empty name and a 9-digit phone number, run full regression, and open a PR."*

### Option B: Use the Default `agy` Session + Skill Name

```bash
agy
```

Then prompt:

> *"Use the `test-automation-lifecycle` skill to add API boundary tests for 10-digit and 13-digit phone numbers on PUT and PATCH, verify everything passes, and create a PR."*

### More Example First-Timer Prompts

- **Add cross-layer E2E coverage:**
  > *"Run `test-automation-lifecycle`: verify that updating a Spartan's gender via API PATCH immediately updates the Web Data table cell casing (`MALE`/`FEMALE`) and gender filter behavior, then create a PR."*
- **Investigate a suspected API or UI change:**
  > *"Run `test-automation-lifecycle`: audit the live Spartan app for any contract or UI drift, heal any outdated locators/types if needed, verify all tests pass, and open a PR."*
- **Run regression & triage without authoring new tests:**
  > *"Run Stage 1 and Stage 5 only: audit the live contract, run the full Playwright suite, triage any failures, and confirm zero `Sp*` records remain."*

---

## 5. Monitoring & Approving Subagents in Antigravity CLI

Because `stlc-orchestrator` delegates work to background subagents, Antigravity CLI provides built-in TUI controls so you can watch every stage live:

| Command / Shortcut | What It Does |
| :--- | :--- |
| `/agents` | Opens the **Agent Manager** panel to switch custom agents or inspect running/completed subagents |
| `↑` / `↓` then `Enter` | Opens **Subagent Detail View** inside `/agents` to inspect a subagent's reasoning, tool calls, and output (`Esc` to go back) |
| `Alt + J` | Jumps directly to the next subagent waiting for a tool approval |
| `Ctrl + K` | Fast-path approves a pending subagent action shown above the prompt box without leaving your main conversation |
| `K` *(in `/agents`)* | Kills a highlighted running subagent if you want to cancel it |
| `/tasks` | Monitors background shell commands (such as long Playwright runs) |
| `@<subagent-name> <msg>` | Sends direct follow-up instructions to an active or idle subagent |

---

## 6. Running Individual STLC Agents Directly

You do not have to run all 6 stages every time. Every specialist supports **execution symmetry** — launch it interactively (`agy --agent <name>`) or non-interactively in scripts/CI (`agy --agent <name> -p "..."`):

### 1. Contract Auditor (Read-Only)
```bash
agy --agent contract-auditor -p "Check Render health and audit live /v3/api-docs against our baseline and types."
```

### 2. Test Planner
```bash
agy --agent test-planner -p "Audit tests/ui/ and design a test plan for missing Edit Spartan validation and navigation edge cases."
```

### 3. Test Author (SDET)
```bash
agy --agent test-author -p "Add a test in tests/api/spartans.api.spec.ts verifying POST accepts both 10-digit and 13-digit phone boundaries, then run typecheck and that spec."
```

### 4. QA Code Reviewer (Read-Only)
```bash
agy --agent qa-reviewer -p "Review all specs in tests/ui/ against AGENTS.md locator, POM, and cleanup rules."
```

### 5. Test Runner & Triage Analyst (Read-Only + Exec)
```bash
agy --agent test-runner-triage -p "Run npm run test:e2e, parse test-results/results.json, triage any failures, and verify 0 Sp* leftovers."
```

---

## 7. Running Playwright & Helper Commands Manually

You can run every test suite and STLC helper script directly from your terminal without launching `agy`:

### Playwright Test Commands
| Command | What It Runs |
| :--- | :--- |
| `npm run typecheck` | Strict TypeScript check (`tsc --noEmit`) |
| `npm test` | Full suite across all 3 projects (`api`, `ui`, `e2e`) |
| `npm run test:api` | REST API specs only (`tests/api/*.spec.ts`) |
| `npm run test:ui` | Web UI specs only (`tests/ui/*.spec.ts`) |
| `npm run test:e2e` | Cross-layer E2E specs only (`tests/e2e/*.spec.ts`) |
| `npm run test:headed` | Runs Playwright with visible Chromium browser |
| `npm run test:debug` | Launches Playwright Inspector step-by-step debugger |
| `npm run test:report` | Opens the generated HTML report (`playwright-report/`) |
| `npx playwright test tests/ui/spartan-crud.ui.spec.ts` | Runs a single spec file |
| `npx playwright test --grep "Edit"` | Runs only tests whose title matches `"Edit"` |

### STLC Helper Scripts (`npm run stlc:*`)
| Command | What It Does |
| :--- | :--- |
| `npm run stlc:health` | Polls `GET /api/v2/hello` until HTTP `200 "Hello World!"` (wakes sleeping Render) |
| `npm run stlc:audit` | Diffs live `/v3/api-docs` against `.agents/skills/spartan-contract-audit/references/openapi-baseline.json` |
| `npm run stlc:triage` | Summarizes `test-results/results.json` (totals, flaky tests, stripped errors, trace/screenshot paths) |
| `npm run stlc:cleanup` | **Dry-run** scan listing any orphaned `Sp*` records in the shared Render DB |
| `npm run stlc:cleanup:apply` | Deletes **only** orphaned records matching `/^Sp[A-Za-z0-9]{6}\b/` |
| `npm run stlc:pr-check` | Checks Git repo, branch, `origin`, forbidden artifacts, and `gh auth status` |

---

## 8. Writing or Extending Tests Yourself

If you edit or author specs manually, follow these 5 core conventions (all enforced by `AGENTS.md` and `qa-reviewer`):

1. **Always import from the custom fixture** (never directly from `@playwright/test`):
   ```ts
   import { expect, test } from '../../fixtures/spartan.fixtures';
   ```
2. **Generate isolated data with `DataGenerator`**:
   - Names always start with `Sp<6-alnum>` (e.g., `SpA9k2Qp Leonidas`).
   - Phones are valid `10`–`13` digit strings (plus helpers `generateTooShortPhone()`, `generateTooLongPhone()`, `generateNonNumericPhone()`).
3. **Guarantee automatic cleanup**:
   - Use `await seedSpartan()` to create and auto-track an API record in one call.
   - Call `trackSpartan(id)` **immediately** after creating a Spartan via UI or `spartanApi.createSpartan()` so teardown runs even if a later assertion fails.
4. **Convert UI vs. API gender casing explicitly**:
   - UI Add/Edit selects, table cells, and View page use `'MALE' | 'FEMALE'` (`DataGenerator.toUiGender()`).
   - REST API and Web Data filter dropdown (`#gender`) use `'Male' | 'Female'` (`DataGenerator.toApiGender()`).
5. **Keep locators inside `pages/*.ts` & avoid `waitForTimeout()`**:
   - Put reusable selectors/actions in Page Object classes and use Playwright web-first assertions (`toBeVisible()`, `toHaveURL()`, `toHaveText()`).

See [`.agents/skills/spartan-test-authoring/examples/spec-patterns.md`](./.agents/skills/spartan-test-authoring/examples/spec-patterns.md) for copy-ready API, UI, validation, and POM templates.

---

## 9. Built-In Safety Nets & Spartan Rules

- **Automatic TypeScript `Stop` Hook (`.agents/hooks.json`):** Whenever an agent finishes a normal turn, `.agents/hooks/typecheck-on-stop.mjs` automatically runs `tsc --noEmit`. If a TypeScript error exists, the agent is prompted to fix it before stopping. *(To disable temporarily, set `"enabled": false` in `.agents/hooks.json`.)*
- **Shared Public DB Protection:** Because the Render Spartan app is shared publicly, tests never assert hard-coded total row counts or static IDs, and `stlc:cleanup:apply` strictly ignores any Spartan whose name does not match `/^Sp[A-Za-z0-9]{6}\b/`.
- **Never Masks Real App Bugs:** During Stage 5 triage, if a test fails because the live Spartan app broke its contract (`APP_DEFECT`), `test-runner-triage` halts PR creation and reports the defect instead of weakening assertions.
- **Known Spartan Quirks Handled Automatically:**
  - `#name` filter uses `aria-label="name contains"` (`getByRole('textbox', { name: 'name contains' })`).
  - Empty Add Spartan submission returns 3 Bean Validation errors in non-deterministic order (asserted unordered).
  - API `gender: null` returns HTTP `400`, whereas an unrecognized enum string like `"Unknown"` returns HTTP `500`.
  - Clicking `#delete_spartan_{id}` deletes immediately with no confirmation dialog or flash banner.

---

## 10. Troubleshooting Common First-Time Issues

| Symptom | Cause | Fix |
| :--- | :--- | :--- |
| **`agy agents` prints nothing** | Command was run outside the repository root | `cd` into `spartan-e2e-automation` and re-run `agy agents` |
| **First test times out or gets `502`/`503`** | Render free-tier instance was asleep (cold start) | Run `npm run stlc:health` to warm it up, then re-run `npm test` |
| **`npm run stlc:cleanup` shows `orphanedCount > 0`** | A previous test run was interrupted (`Ctrl+C`) before `afterEach` teardown ran | Run `npm run stlc:cleanup:apply`, then verify `npm run stlc:cleanup` returns `0` |
| **Stage 6 outputs a Local PR Draft instead of opening a GitHub PR** | Workspace lacks `.git`, `origin` remote, or `gh auth login` | Run `npm run stlc:pr-check` and follow the printed `blockers` (see [Step 4](#step-4-one-time-git--github-setup-for-stage-6-automated-pr-creation)) |
| **`npm run stlc:audit` reports `DRIFT_DETECTED`** | Live Spartan `/v3/api-docs` changed from our baseline | Inspect the JSON diff. If it's an intentional app upgrade, update `types/spartan.types.ts` / `spartan-api-client.ts` and sync baseline via `node .agents/skills/spartan-contract-audit/scripts/audit-openapi.mjs --update-baseline` |
| **Network error (`ENOTFOUND`) inside a sandboxed agent** | Sandbox blocks outbound network access to Render | Approve unsandboxed execution (`Ctrl+K` / `Alt+J`) for network-dependent test/health commands |
