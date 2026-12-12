# Test Plan — <Feature / Requirement Title>

## 1. Objective & Scope
- **Trigger:** <User request / ticket / contract change / bug fix>
- **Stage 1 Contract Status:** <CLEAN | DRIFT_DETECTED (summary)>
- **In-Scope Layers:** `api` / `ui` / `e2e`
- **Out of Scope:** <Explicit exclusions>

## 2. Coverage Matrix

| Test ID | Layer (`api`/`ui`/`e2e`) | Scenario & Priority (`P0`/`P1`/`P2`) | Preconditions / Data Strategy | Key Assertions | Target Spec File |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-01 | `ui` | <Positive/Negative scenario> (`P0`) | `seedSpartan()` / `trackSpartan()` | <Web-first UI & API assertions> | `tests/ui/<spec>.spec.ts` |

## 3. Framework Changes Required
- **Page Objects (`pages/`):** <None or exact methods/locators>
- **API Client (`utilities/spartan-api-client.ts`):** <None or exact endpoints>
- **Types / Fixtures (`types/`, `fixtures/`):** <None or exact interfaces>

## 4. Spartan Isolation & Risk Checklist
- [ ] All created records use `DataGenerator` (`Sp<6-alnum>` names, `10`–`13` digit phones)
- [ ] Every created ID is tracked via `seedSpartan()` or `trackSpartan(id)`
- [ ] Zero hard-coded Spartan IDs or total row counts
- [ ] Explicit `MALE`/`FEMALE` (UI) vs `Male`/`Female` (API & filter) verification where applicable
- [ ] Unordered assertion used if checking multi-field Bean Validation error lists
