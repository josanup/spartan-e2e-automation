---
name: test-automation-lifecycle
description: >-
  Master orchestrator skill for the Spartan Playwright E2E test automation
  lifecycle (STLC). Use this skill whenever the user wants to run an end-to-end
  test automation workflow from Stage 1 (Environment & Contract Audit) through
  Stage 2 (Test Planning), Stage 3 (Test & POM Authoring), Stage 4 (QA Code
  Review), Stage 5 (Execution, Failure Triage & Cleanup), and Stage 6 (Git
  Branching, Commit & Pull Request Creation) by coordinating the specialized
  STLC subagents.
---

# Test Automation Lifecycle (`test-automation-lifecycle`)

This skill turns the primary Antigravity CLI agent (or `agy --agent stlc-orchestrator`) into the **STLC Orchestrator**, driving a QA requirement, feature ticket, bug reproduction, or regression task cleanly from **Stage 1 through Stage 6 (PR Creation)** using the workspace's specialized subagents.

---

## Subagent Roster Used by This Skill

| Stage | Subagent (`TypeName`) | Role | Mode |
| :--- | :--- | :--- | :--- |
| **Stage 1** | `contract-auditor` | Environment health & OpenAPI drift check | Read-only |
| **Stage 2** | `test-planner` | Coverage gap analysis & structured test plan | Plan-only |
| **Stage 3** | `test-author` | POM, API client, fixture & spec implementation | Read/Write + Exec |
| **Stage 4** | `qa-reviewer` | Playwright & isolation code review gate | Read-only |
| **Stage 5** | `test-runner-triage` | Suite execution, failure triage & `Sp*` cleanup | Read-only + Exec |
| **Stage 6** | *Orchestrator (self)* | Branching, commit, push & GitHub PR creation | Git + `gh` CLI |

---

## End-to-End 6-Stage Execution Procedure

Track progress live with `update_steps` across all 6 stages. Do not skip quality gates unless the user explicitly asks for a subset (e.g., *"plan only"* or *"run regression only"*).

### Stage 1: Environment, Contract & Branch Readiness

1. **Check Git/PR readiness early** so authoring happens on a feature branch (never directly on `main`/`master`):
   ```powershell
   node .agents/skills/test-automation-lifecycle/scripts/prepare-pr.mjs
   ```
   - If `isGitRepo` is `true` and `currentBranch` is `main` or `master` (with a clean tree), create a descriptive branch now:
     `git checkout -b test/<short-kebab-slug>`
   - If `isGitRepo` is `false` or `hasOrigin` is `false`, record the blocker so Stage 6 outputs a ready-to-paste PR draft instead of failing unexpectedly.
2. **Invoke `contract-auditor`** (`invoke_subagent` with `TypeName: "contract-auditor"`, `Role: "Contract Auditor"`):
   - Ask it to verify live Spartan health (`GET /api/v2/hello`) and run the OpenAPI drift audit (`audit-openapi.mjs`) against `types/spartan.types.ts` and `utilities/spartan-api-client.ts`.
   - If `BREAKING` drift is detected, pass those findings into Stage 2 so the test plan addresses contract updates first.

---

### Stage 2: Requirements Analysis & Test Planning

1. **Invoke `test-planner`** (`invoke_subagent` with `TypeName: "test-planner"`, `Role: "Test Planner"`):
   - Provide the user's goal, Stage 1 contract findings, and instruct it to follow [test-plan-template.md](./resources/test-plan-template.md).
   - Require exact target files (`pages/`, `utilities/`, `types/`, `tests/{api,ui,e2e}/`), positive + negative/boundary cases, and explicit `seedSpartan` / `trackSpartan` cleanup design.
2. **Checkpoint (optional for large changes):** If the task is ambiguous or spans many new files, briefly confirm scope with the user before authoring. If the user's request is clear and scoped, proceed directly to Stage 3.

---

### Stage 3: Test Script & Page Object Development

1. **Invoke `test-author`** (`invoke_subagent` with `TypeName: "test-author"`, `Role: "Test Author SDET"`):
   - Pass the exact Test Plan from Stage 2 and any Stage 1 contract updates.
   - Require `test-author` to:
     - Follow `.agents/skills/spartan-test-authoring/SKILL.md` and `AGENTS.md`.
     - Run `npm run typecheck` (`0` errors).
     - Run the newly added/modified spec(s) via `npx playwright test <spec>` and confirm they pass.
     - Run `node .agents/skills/spartan-test-runner/scripts/cleanup-spartans.mjs` and confirm `0` leftover `Sp*` records.

---

### Stage 4: QA Code Review Gate

1. **Invoke `qa-reviewer`** (`invoke_subagent` with `TypeName: "qa-reviewer"`, `Role: "QA Code Reviewer"`):
   - Pass the exact list of files created/modified by `test-author` and the Stage 2 Test Plan.
   - Require an explicit verdict: `APPROVED` or `CHANGES_REQUESTED`.
2. **Feedback Loop (max 2 iterations):**
   - If `CHANGES_REQUESTED`, send the blocking findings back to the existing `test-author` subagent via `send_message` to resolve, then re-verify with `qa-reviewer` via `send_message`.
   - Proceed to Stage 5 only once `qa-reviewer` returns `APPROVED`.

---

### Stage 5: Suite Execution, Failure Triage & Cleanup Verification

1. **Invoke `test-runner-triage`** (`invoke_subagent` with `TypeName: "test-runner-triage"`, `Role: "Test Runner and Triage"`):
   - Run the affected layer(s) and full regression (`npm test`) to guarantee zero regressions across `api`, `ui`, and `e2e`.
   - Parse `test-results/results.json` via `parse-results.mjs` and verify `0` orphaned `Sp*` records via `cleanup-spartans.mjs`.
2. **Triage Routing (max 2 self-heal iterations):**
   - `PASS` (all tests green, `0` orphaned `Sp*` records) → Proceed to **Stage 6**.
   - `FAIL_TEST_FIX_NEEDED` (`TEST_OR_LOCATOR_DRIFT`) → Send the triage evidence and recommended fix back to `test-author`, re-run `qa-reviewer` on the fix, and re-run `test-runner-triage`.
   - `FAIL_APP_DEFECT` → Do **not** weaken assertions to hide a real Spartan bug. Stop before Stage 6 PR creation (unless the user wants a regression/xfail PR), surface the defect report with API/UI evidence, and ask the user how to proceed.
   - `FAIL_INFRA` → Retry once after verifying live health with `check-health.mjs`; if Render remains down, report the environment block and pause before Stage 6.

---

### Stage 6: Branching, Commit & Pull Request Creation

Only enter Stage 6 when **all quality gates pass**:
- `npm run typecheck` = `0` errors
- `qa-reviewer` = `APPROVED`
- `test-runner-triage` = `PASS` with `0` leftover `Sp*` records

1. **Re-run PR readiness check:**
   ```powershell
   node .agents/skills/test-automation-lifecycle/scripts/prepare-pr.mjs
   ```
2. **Inspect the diff & verify zero unwanted artifacts:**
   - Ensure `.env`, `test-results/`, `playwright-report/`, and unrelated scratch files are NOT staged.
3. **Draft the PR description** using [pr-template.md](./resources/pr-template.md), populating exact Stage 1–5 results (contract status, test plan table, QA review verdict, exact pass/fail counts & duration, and `0` leftover `Sp*` confirmation).
4. **Execute Git Commit, Push & PR Creation:**
   - **If `canCreatePr` is `true`:**
     1. Ensure you are on a feature branch (`test/<slug>`), never `main`/`master`.
     2. Stage only intended test/framework files (`git add <files>`).
     3. Commit with a conventional commit message, e.g.:
        `git commit -m "test(e2e): add <concise description>"`
     4. Push branch: `git push -u origin <branch-name>`
     5. Create the PR via GitHub CLI (`gh pr create --title "<title>" --body-file <temp-pr-body.md>`), then delete the temporary PR body file if created inside the workspace (or write it in the artifact/scratch folder so the repo stays clean).
     6. Capture and return the live PR URL!
   - **If `canCreatePr` is `false`** (e.g., workspace is not yet a Git repository, `origin` remote is missing, or `gh auth status` is not logged in):
     1. Clearly list the `blockers` reported by `prepare-pr.mjs` and the exact one-time setup commands (`git init`, `git remote add origin ...`, or `gh auth login`).
     2. Output the complete, ready-to-use **Commit Message**, **PR Title**, and **PR Body** (from `pr-template.md`) so the user can create the PR immediately once connected.
5. **Deliver Final STLC Summary Report** formatted with [stlc-report-template.md](./resources/stlc-report-template.md).
