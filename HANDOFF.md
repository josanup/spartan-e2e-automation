# Spartan Application E2E Analysis & Handoff

> **Purpose:** Self-contained technical reference for future sessions building the end-to-end (UI + API) test automation framework for the Spartan application. All details below were directly observed against the live application and its OpenAPI specification.

---

## 1. Project Context & Current Status

- **Workspace:** `c:\Cydeo\VS Code Projects\spartan-e2e-automation`
- **Target Base URL:** `https://spartan-app-new-nonsecure.onrender.com`
- **Current State:**
  - Full non-destructive UI exploration (empty & populated states) and Swagger/OpenAPI inspection are complete.
  - **Playwright + TypeScript Page Object Model (POM) framework is implemented and verified:**
    - `npm run typecheck` (`tsc --noEmit`) passes with `0` errors.
    - `npm test` passes **19/19 tests** (`api`, `ui`, and `e2e` projects in `20.5s`) against the live Render deployment with `0` leftover `Sp*` test records.
  - **Antigravity CLI (`agy`) Agentic STLC Framework is implemented:**
    - Always-on workspace rules in `AGENTS.md`.
    - 6 custom STLC agents under `.agents/agents/<name>/agent.md` (`stlc-orchestrator`, `contract-auditor`, `test-planner`, `test-author`, `qa-reviewer`, `test-runner-triage`).
    - 5 modular skills under `.agents/skills/<name>/SKILL.md`, led by the `test-automation-lifecycle` master orchestrator skill covering Stage 1 (Contract Audit) through Stage 6 (Branching, Commit & PR Creation), backed by cross-platform Node.js `.mjs` scripts (`npm run stlc:*`).
    - Lifecycle `Stop` TypeScript gate in `.agents/hooks.json` + `.agents/hooks/typecheck-on-stop.mjs`.

---

## 2. Application Architecture & Environment Notes

- **Dual Surface (Server-Rendered Web UI + Spring Boot REST API):**
  - **Web UI (`/web/v2/...`):** Server-rendered HTML (Thymeleaf-style conditionals) using Bootstrap `4.1.3` CSS and FontAwesome `5.4.1` CSS across all UI pages. `/web/v2/spartans` additionally loads jQuery `3.5.1` and DataTables jQueryUI CSS `1.10.15` (no DataTables JS file is loaded; table filtering is implemented via inline vanilla JS).
  - **REST API (`/api/v2/...`):** Spring Boot REST API documented with OpenAPI `3.0.1` (`OAS 3.0`) at `/swagger-ui/index.html` and raw JSON spec at `/v3/api-docs`.
- **Authentication:** None (`nonsecure`). There is no login flow in the UI and no `securitySchemes` or `Authorize` button in Swagger UI.
- **Hosting & Shared Data Characteristics:**
  - Hosted on a shared public Render instance, which may sleep when idle (**cold-start latency** on initial requests) and may contain records created/modified by other users.
  - **Important for tests:** Never hard-code expected total counts or fixed IDs; always seed and clean up isolated test data per test/run.

---

## 3. Web UI Sitemap, Exact DOM Locators & Behavior

### Shared Elements (All `/web/v2/...` UI Pages)
- **Top Navbar:** `<nav class="navbar navbar-dark bg-primary fixed-top">` with `<a class="navbar-brand" href="/web/v2/home">` (brand text varies per page).
- **Footer:**
  ```html
  <footer>
    <div class="footer-copyright text-muted text-center">
      <span>A Spartan will never give up!</span><br>
      <span>© CYDEO – All Rights Reserved.</span>
    </div>
  </footer>
  ```
- **Favicon:** `https://icons-for-discord.s3.amazonaws.com/spartan.gif` *(Quirk: Edit page `/web/v2/spartans/edit/{id}` uses `https://media.tenor.com/bPF8wV22nVEAAAAC/teste.gif` instead).*

---

### A. Home Page (`/web/v2/home`)
- **Title:** `Spartan Home`
- **Navbar Brand:** `"Spartan Home Page "` -> `/web/v2/home`
- **Main Content:**
  - Logo: `img[alt="logo"]`
  - Heading: `<h1>Home</h1>` (with home icon)
  - Navigation links:
    1. `"Web Data"` -> `href="/web/v2/spartans"`
    2. `"Add Spartan"` -> `href="/web/v2/spartans/add"`
    3. `"API Doc"` -> `href="/swagger-ui/index.html"` (`target="_blank"`)

---

### B. Web Data / Spartan List (`/web/v2/spartans`)
- **Title:** `All Spartan`
- **Navbar Brand:** `a.navbar-brand[href="/web/v2/home"]` (`"Spartan List "` with `<i class="fa fa-unlock">`)
- **Top Action Buttons & Counters:**
  - Add button: `a#add_spartan_btn` (`href="/web/v2/spartans/add"`, `class="btn btn-primary btn-lg"`, text `Add Spartan`)
  - Home button: `a#back_to_home_btn` (`href="/web/v2/home"`, `class="btn btn-default btn-lg"`, text `Back to Home`)
  - Total counter / reset link: `a#total` (`type="button"`, `onclick="reset()"`, `class="btn btn-success btn-lg float-right text-light"`, text `Total: <N>`)
  - Filtered count badge: `<p class="label label-info float-right">Filtered Result Number: <span id="total_up_count"><N></span><br></p>` (empty `<span>` when DB has 0 records)

#### Empty-State Behavior (0 Spartans in DB)
- Renders `<h2>No record found !! Try to add one</h2>` inside `<div class="container my-5">`.
- `#myTable` and the search/filter controls (`#name`, `#gender`, `#search`, `#clear`) are **omitted from the DOM**.
- **Known JS Console Error on Empty State:** `window.onload` unconditionally calls `filterTableButton()`, throwing:
  `Uncaught TypeError: Cannot read properties of null (reading 'rows') at filterTableButton` because `#myTable tbody` does not exist.

#### Populated-State Filter Controls & Table (`table#myTable`)
- **Filter Controls** (rendered in a plain `<div>`, NOT inside a `<form>` and NOT inside `<tfoot>`; no pagination controls exist):
  - Name label/input: `<label for="name">Name: </label>` + `<input id="name" type="text" placeholder="Name Contains..." aria-label="name contains" aria-describedby="basic-addon2">`
  - Gender label/select: `<label for="gender">Gender: </label>` + `<select id="gender" data-style="btn-primary">`
    - `<option disabled="" selected="" value="">Select Gender</option>`
    - `<option value="Male">Male</option>`
    - `<option value="Female">Female</option>`
  - Search button: `<button id="search" class="btn btn-primary" onclick="filterTableButton()" type="button">Search</button>`
  - Clear button: `<button id="clear" class="btn btn-danger" onclick="reset()" type="reset">Clear</button>`
  - *(Note: Inline CSS contains `#myTable tfoot` rules, though `<tfoot>` is not rendered in the DOM.)*
- **Client-Side Filtering Mechanics:**
  - `filterTableButton()` reads `#name` and `#gender`, iterates `document.querySelector("#myTable tbody").rows`, checks `cells[1]` (Name) and `cells[3]` (Gender), sets `row.style.display` to `""` or `"none"`, and updates `#caption` (`"Total returned : " + count`) and `#total_up_count` (`count`).
  - URL query parameters are **not** used; `a#total` keeps displaying `Total: <total_records>` while `#caption` and `#total_up_count` reflect the filtered visible count.
  - `reset()` (called by `#clear` and `#total`) clears `#name` and `#gender` and re-runs `filterTableButton()`, restoring all rows (`display: ""`).
- **Table Structure (`<table id="myTable" class="table table-striped table-responsive-md table-hover border">`):**
  - Caption: `<caption id="caption">Total returned : <N></caption>`
  - `<thead class="thead-dark">` Column Index Mapping (`tbody tr td`):
    - `cells[0]`: `ID` (numeric string)
    - `cells[1]`: `Name`
    - `cells[2]`: `Phone`
    - `cells[3]`: `Gender` (rendered inside `<span>MALE</span>` or `<span>FEMALE</span>`)
    - `cells[4]`: `View` -> `a#view_spartan_{id}` (`href="/web/v2/spartans/{id}"`, `class="btn btn-primary"`, icon `<i class="fas fa-user-shield">`)
    - `cells[5]`: `Edit` -> `a#edit_spartan_{id}` (`href="/web/v2/spartans/edit/{id}"`, `class="btn btn-warning"`, icon `<i class="fas fa-user-edit ml-2 text-light">`)
    - `cells[6]`: `Delete` -> `a#delete_spartan_{id}` (`href="/web/v2/spartans/delete/{id}"`, `class="btn btn-primary btn-danger"`, icon `<i class="fas fa-user-times ml-2">`)

---

### C. Add Spartan Page (`/web/v2/spartans/add`)
- **Title:** `Add New Spartan` | **Navbar Brand:** `"Add Spartan Page "` -> `/web/v2/home`
- **Heading:** `<h3>Add Spartan</h3>`
- **Form:** `<form action="/web/v2/spartans/add" method="post">`
  - **Name:** `<label for="name" class="col-form-label">Name:</label>` + `<input type="text" class="form-control" id="name" placeholder="Mike" name="name" value="">`
  - **Gender:** `<label for="genderSelect">Gender:</label>` + `<select class="form-control" id="genderSelect" name="gender">`
    - `<option value="" disabled="">Select</option>` *(Note: `disabled` without `selected`, so browsers auto-default to `"MALE"`)*
    - `<option value="MALE">MALE</option>`
    - `<option value="FEMALE">FEMALE</option>`
  - **Phone:** `<label for="phone" class="col-form-label">Phone</label>` + `<input type="text" class="form-control" id="phone" placeholder="1234567890" name="phone" value="">`
  - **Hidden ID:** `<input type="hidden" id="id" name="id" value="">`
  - **Form Buttons:**
    - Submit: `<button type="submit" class="btn btn-success">Save</button>`
    - Cancel: `<a class="btn btn-danger" href="/web/v2/spartans" role="button">Cancel</a>`
- **Bottom Links (`<div style="text-align: right">`):**
  - `<a href="/web/v2/spartans">Back to the List</a>`
  - `<a href="/web/v2/home">Back to Home</a>`
- **Validation & Submit Behavior:**
  - **Client-side validation:** None (no `required`, `minlength`, `maxlength`, or `pattern` attributes).
  - **Server-side validation error:** Re-renders `/web/v2/spartans/add` with `<div class="invalid-feedback" style="display: block"><ul><li>...</li></ul></div>` under the failing field(s). Observed error messages on empty submit:
    - Under Name: `The name is required.`
    - Under Phone: `The phone number is required.` and `The phone number should be 10 to 13 characters long, and can only include digits.`
  - **Valid submit:** `POST /web/v2/spartans/add` -> `302` redirect to `GET /web/v2/spartans`. **No flash/alert banner** is rendered (`alerts: []`); the new Spartan appears as the last row in `#myTable tbody`.

---

### D. View Spartan Detail Page (`/web/v2/spartans/{id}`)
- **Title:** Dynamic — `<Spartan Name>` (e.g., `LeonidasTemp`)
- **Navbar Brand:** `"Spartan Details Page "` -> `/web/v2/home`
- **Heading:** `<h3>Spartan Details</h3>`
- **Displayed Fields** (inside `<form>` with no `action`/`method`; inputs have no `name` attribute):
  - Name: `input#name[type="text"][readonly].form-control-plaintext` (value = Spartan name)
  - Gender: `input#gender[type="text"][readonly].form-control-plaintext` (value = `MALE` / `FEMALE`)
  - Phone: `input#phone[type="text"][readonly].form-control-plaintext` (value = phone digits)
- **Navigation Links (bottom right; no Edit or Delete button on this page):**
  - `<a href="/web/v2/spartans">Back to the List</a>`
  - `<a href="/web/v2/home">Back to Home</a>`
- **Missing ID Behavior:** `GET /web/v2/spartans/{missingId}` returns HTTP `404` `ExceptionWrapper` JSON (`"Spartan with the given ID number could not be found."`).

---

### E. Edit Spartan Page (`/web/v2/spartans/edit/{id}`)
- **Title:** Dynamic — `Edit - <Spartan Name>` (e.g., `Edit - LeonidasTemp`)
- **Navbar Brand:** `"Edit Spartan Page "` -> `/web/v2/home`
- **Heading:** `<h3>Edit Spartan</h3>`
- **Form:** `<form action="/web/v2/spartans/update/{id}" method="post">` *(No hidden `_method` or `id` inputs.)*
  - **Name:** `input#name[type="text"][name="name"][placeholder="Mike"]` (prefilled, no HTML5 validation attributes)
  - **Gender:** `select#genderSelect[name="gender"]` with `""` (`Select`, `disabled`), `"MALE"`, `"FEMALE"` (current gender marked `selected="selected"`)
  - **Phone:** `input#phone[type="text"][name="phone"][placeholder="1234567890"]` (prefilled, no HTML5 validation attributes)
  - **Form Buttons:**
    - Submit: `<button type="submit" class="btn btn-primary">Update</button>`
    - Cancel: `<a class="btn btn-danger" href="/web/v2/spartans" role="button">Cancel</a>`
- **Bottom Links:** `[ <a href="/web/v2/spartans">Back to the List</a> ] [ <a href="/web/v2/home">Back to Home</a> ]`
- **Update Submit Behavior:** `POST /web/v2/spartans/update/{id}` -> `302` redirect to `GET /web/v2/spartans` (no alert/flash banner; updated row reflects changes immediately).
- **Missing ID Behavior:** `GET /web/v2/spartans/edit/{missingId}` returns HTTP `404` `ExceptionWrapper` JSON. (`/web/v2/spartans/{id}/edit` is invalid and returns `"No static resource..."`.)

---

### F. Delete Spartan Flow (`GET /web/v2/spartans/delete/{id}`)
- Clicking `a#delete_spartan_{id}` triggers **no JavaScript `confirm()` dialog, no modal, and no confirmation page**.
- It immediately navigates via `GET /web/v2/spartans/delete/{id}` (`302`) -> redirects to `GET /web/v2/spartans` (`200`), removing the row from `#myTable`.

---

## 4. Complete REST API Contract (`/swagger-ui/index.html` & `/v3/api-docs`)

- **OpenAPI Spec:** `3.0.1` (`https://spartan-app-new-nonsecure.onrender.com/v3/api-docs`)
- **Title / Version:** `Spartan Rest API` / `1.0`
- **Description:** `An API with simple CRUD Operations to practice Rest API`
- **Contact:** `Adam` (`adam@cydeo.com`)
- **Security:** None

### Endpoints (8 Total)

| Tag | Method & Path | OperationId | Inputs | Documented Responses (`produces`) |
| :--- | :--- | :--- | :--- | :--- |
| `Spartan API` | `GET /api/v2/spartans` | `getAllSpartans` | None | `200` `ResponseWrapper`, `500` `ExceptionWrapper` (`application/json`) |
| `Spartan API` | `GET /api/v2/spartans/{id}` | `getSpartanById` | Path `id` (`int64`, req) | `200` `ResponseWrapper`, `404` `ExceptionWrapper`, `500` `ExceptionWrapper` (`application/json`) |
| `Spartan API` | `GET /api/v2/spartans/search` | `getAllSpartansBasedOnSearchCriteria` | Query `nameContains` (`string`, opt), `gender` (`string`, opt) | `200` `ResponseWrapper`, `400` `ExceptionWrapper`, `500` `ExceptionWrapper` (`application/json`) |
| `Spartan API` | `POST /api/v2/spartans` | `createSpartan` | Body `SpartanDTO` (`application/json`, req) | `201` `ResponseWrapper`, `400` `ExceptionWrapper`, `409` `ExceptionWrapper`, `500` `ExceptionWrapper` (`application/json`) |
| `Spartan API` | `PUT /api/v2/spartans/{id}` | `updateSpartan` | Path `id` (`int64`, req), Body `SpartanDTO` (`application/json`, req) | `200` `ResponseWrapper`, `400` `ExceptionWrapper`, `404` `ExceptionWrapper`, `500` `ExceptionWrapper` (`application/json`) |
| `Spartan API` | `PATCH /api/v2/spartans/{id}` | `updateSpartanPartially` | Path `id` (`int64`, req), Body `SpartanPartialUpdateDTO` (`application/json`, req) | `200` `ResponseWrapper`, `400` `ExceptionWrapper`, `404` `ExceptionWrapper`, `500` `ExceptionWrapper` (`application/json`) |
| `Spartan API` | `DELETE /api/v2/spartans/{id}` | `deleteSpartanById` | Path `id` (`int64`, req) | `200` `ResponseWrapper`, `404` `ExceptionWrapper`, `409` `ExceptionWrapper`, `500` `ExceptionWrapper` (`application/json`) |
| `Hello API` | `GET /api/v2/hello` | `home` | None | `200` `string` (`text/plain`: `"Hello World!"`), `500` `ExceptionWrapper` (`application/json`, `application/xml`) |

### Standard Response Messages & Examples
- **`200 GET /api/v2/spartans`:** `{"message":"Successfully retrieved all the Spartans.","totalElement":<N>,"data":[...]}`
- **`200 GET /api/v2/spartans/{id}`:** `{"message":"Successfully retrieved the Spartan.","totalElement":1,"data":{"id":1,"name":"Leonidas","gender":"Male","phone":"1234567890"}}`
- **`200 GET /api/v2/spartans/search`:** `{"message":"Successfully queried all the Spartans.","totalElement":<N>,"data":[...]}`
- **`201 POST /api/v2/spartans`:** `{"message":"Successfully created the Spartan.","totalElement":1,"data":{"id":1,"name":"Leonidas","gender":"Male","phone":"1234567890"}}`
- **`200 PUT / PATCH /api/v2/spartans/{id}`:** `{"message":"Successfully updated the Spartan.","totalElement":1,"data":{...}}`
- **`200 DELETE /api/v2/spartans/{id}`:** `{"message":"Successfully deleted the Spartan."}`
- **`400` Validation Error (`PUT`/`PATCH`/`POST`):** `message: "Invalid Input(s)"`, `httpStatus: "BAD_REQUEST"`, `errorCount`, `validationExceptions`:
  - `name`: `"The name is required."`
  - `gender`: `"The gender is required, and can only have 'Male' or 'Female' values."`
  - `phone`: `"The phone number should be 10 to 13 characters long, and can only include digits."`
- **`400` Validation Error (`GET /search`):**
  - `name`: `"The 'name contains' can not include only spaces, if provided."`
  - `gender`: `"The gender can only have 'Male' or 'Female' values, if provided."`
- **`404` Not Found:** `{"message":"Spartan with the given ID number could not be found.","httpStatus":"NOT_FOUND","localDateTime":"..."}`
- **`409` Conflict (`POST`):** `"Spartan with this ID number already exists."` (`CONFLICT`)
- **`409` Conflict (`DELETE`):** `"Spartan with this ID number can not be deleted/already deleted."` (`CONFLICT`)
- **`500` Error:** `"Action failed: An error occurred!"` (`INTERNAL_SERVER_ERROR`)

### Schemas (`components.schemas`)
1. **`SpartanDTO`** (`required: ["gender", "name", "phone"]`):
   - `id`: `integer` (`int64`, `readOnly: true`)
   - `name`: `string` (non-null, e.g. `"Leonidas"`)
   - `gender`: `string` (`enum: ["Male", "Female"]`)
   - `phone`: `string` (`pattern: "^\\d{10,13}$"`, e.g. `"1234567890"`)
2. **`SpartanPartialUpdateDTO`** (all `nullable: true`, none required):
   - `name`: `string` (cannot be empty/blank if provided)
   - `gender`: `string` (`enum: ["Male", "Female"]`)
   - `phone`: `string` (10–13 digits enforced server-side; `pattern` omitted in OpenAPI schema)
3. **`ResponseWrapper`:** `message` (`string`), `totalElement` (`int32`, nullable), `data` (`oneOf: [SpartanDTO, SpartanDTOList]`, nullable)
4. **`SpartanDTOList`:** `spartanList` (`SpartanDTO[]`)
5. **`ExceptionWrapper`:** `message` (`string`), `httpStatus` (`string`, Spring `HttpStatus` enum), `localDateTime` (`date-time`), `errorCount` (`int32`, nullable), `validationExceptions` (`ValidationExceptionWrapper[]`, nullable)
6. **`ValidationExceptionWrapper`:** `errorField` (`string`), `rejectedValue` (`object`), `reason` (`string`)

---

## 5. Known Quirks, Mismatches & E2E Automation Guidelines

1. **UI vs. API Gender Casing Mismatch:**
   - `/web/v2/spartans/add` and `/web/v2/spartans/edit/{id}` submit `"MALE"` / `"FEMALE"`; `/web/v2/spartans` table cells render `<span>MALE</span>` / `<span>FEMALE</span>`; `/web/v2/spartans/{id}` View displays `"MALE"` / `"FEMALE"`.
   - `/web/v2/spartans` filter `<select id="gender">` uses `"Male"` / `"Female"`.
   - REST API (`/api/v2/spartans`, `/search`, `SpartanDTO`) stores, validates, and returns TitleCase `"Male"` / `"Female"`.
   - **Automation Rule:** Normalize/compare gender explicitly across UI (`UPPERCASE`) and API (`TitleCase`) layers.
2. **OpenAPI `ResponseWrapper.data` vs. Live JSON:**
   - The OpenAPI schema models `data` as `oneOf: [SpartanDTO, SpartanDTOList]` (which has a `spartanList` wrapper), whereas live `GET /api/v2/spartans` and `GET /api/v2/spartans/search` return `data` directly as a JSON array `[...]`. Build API POJOs/types to deserialize `data` as either a single `Spartan` object or `List<Spartan>` / `Spartan[]`.
3. **Render Cold Starts & Empty-State Console Error:**
   - Add a pre-suite health/warmup hook hitting `GET /api/v2/hello` (expecting `200 "Hello World!"`) with generous timeout/retry so Render wakes up before UI tests run.
   - Avoid failing tests on the known `filterTableButton()` console `TypeError` if the DB happens to be empty on `/web/v2/spartans`.
4. **Test Isolation (Shared Public DB):**
   - Generate unique names (e.g., timestamp/UUID suffix) per test.
   - Seed records via `POST /api/v2/spartans` when testing View, Edit, Filter, or Delete independently, and always clean up created IDs via `DELETE /api/v2/spartans/{id}` in `afterEach`/`afterAll` hooks (ignoring `404` if the test itself deleted the record).
   - Locate dynamic rows by unique name or created `id` (`#view_spartan_{id}`, `#edit_spartan_{id}`, `#delete_spartan_{id}`).
5. **Recommended Coverage Matrix:**
   - **API Functional & Contract Tests:** `GET /hello`, `POST` (`201` + `400` validation matrix), `GET` all & by ID (`200` + `404`), `GET /search` (`nameContains`, `gender`, combined, invalid `400` cases), `PUT` (`200`, `400`, `404`), `PATCH` (partial updates + `400`/`404`), `DELETE` (`200` + subsequent `404`).
   - **UI E2E & Cross-Layer Tests:**
     - Home navigation & links (`Web Data`, `Add Spartan`, `API Doc`).
     - UI Create -> verify row in `#myTable` -> verify persisted via `GET /api/v2/spartans` (including `Male`/`Female` mapping) -> verify View page (`/web/v2/spartans/{id}`).
     - UI Create negative validation (empty/invalid name, invalid phone length/non-digits) & Cancel button.
     - API Seed -> UI Filter (`#name`, `#gender`, combined, no-match `Total returned : 0`, `#clear` & `#total` reset).
     - API Seed -> UI Edit (`/web/v2/spartans/edit/{id}`) -> verify updated table row & `GET /api/v2/spartans/{id}`, plus Edit Cancel & Edit validation.
     - API Seed -> UI Delete (`#delete_spartan_{id}`) -> verify row removed from UI & `GET /api/v2/spartans/{id}` returns `404`.
6. **Runtime Quirks Confirmed During Live Playwright Execution:**
   - **Web Data `#name` Filter Accessible Name:** `<input id="name" aria-label="name contains" placeholder="Name Contains...">` has `aria-label="name contains"`, which overrides `<label for="name">Name:</label>` in the accessibility tree. Locate it with `getByRole('textbox', { name: 'name contains' })` (not `getByLabel('Name:')`).
   - **Non-Deterministic Bean Validation Error Order:** Empty form submission on `/web/v2/spartans/add` returns the 3 `.invalid-feedback li` messages (`The name is required.`, `The phone number is required.`, `The phone number should be 10 to 13 characters long, and can only include digits.`) in non-deterministic order; assert unordered containment (e.g., `toHaveCount(3)` + `arrayContaining`) rather than strict array index order.
   - **API `gender` Invalid Enum String vs. `null`:** Sending an unrecognized enum string (e.g., `"Unknown"`) to `POST /api/v2/spartans` throws a Jackson deserialization error caught as HTTP `500`, whereas sending `gender: null` triggers Spring Bean Validation HTTP `400` (`BAD_REQUEST`) with `validationExceptions`.

---

## 6. Implemented Automation Framework Overview

### Directory Layout

```text
spartan-e2e-automation/
├── pages/                          # Page Object Model (locators & actions)
│   ├── base.page.ts                # Shared navbar, footer, navigation helpers
│   ├── home.page.ts                # /web/v2/home + new-tab Swagger UI opener
│   ├── spartans-list.page.ts       # /web/v2/spartans table, filters & row actions
│   ├── add-spartan.page.ts         # /web/v2/spartans/add form & validation errors
│   ├── view-spartan.page.ts        # /web/v2/spartans/{id} read-only details
│   └── edit-spartan.page.ts        # /web/v2/spartans/edit/{id} update & cancel
├── tests/
│   ├── api/
│   │   ├── hello.api.spec.ts       # GET /api/v2/hello contract
│   │   └── spartans.api.spec.ts    # Full CRUD, /search, 400 validation, 404 cases
│   ├── ui/
│   │   ├── home.ui.spec.ts         # Home branding, navigation & Swagger new tab
│   │   ├── spartan-crud.ui.spec.ts # Add, validation, Cancel, View, Edit, Delete
│   │   └── spartan-search.ui.spec.ts # Client-side Name/Gender filter & Clear/Total reset
│   └── e2e/
│       └── spartan-lifecycle.e2e.spec.ts # Cross-layer UI <-> API E2E lifecycles
├── utilities/
│   ├── env.ts                      # Typed .env loader (dotenv)
│   ├── data-generator.ts           # @faker-js/faker data + MALE/Male converters
│   └── spartan-api-client.ts       # Typed Playwright APIRequestContext wrapper (8 endpoints)
├── fixtures/
│   └── spartan.fixtures.ts         # POM injection, spartanApi, seedSpartan, trackSpartan cleanup
├── types/
│   └── spartan.types.ts            # Spartan, ResponseWrapper<T>, ExceptionWrapper, UiSpartanRow
├── global-setup.ts                 # Polls GET /api/v2/hello for Render cold-start warmup
├── playwright.config.ts            # Projects: api, ui, e2e; HTML + JSON reporters; trace/video on retry/failure
├── tsconfig.json                   # Strict TypeScript config (noEmit: true)
├── package.json                    # Scripts & devDependencies
├── .env.example                    # Committed environment template
├── .env                            # Local environment config (git-ignored)
├── .gitignore
├── README.md
└── HANDOFF.md
```

### Design Conventions & Guardrails
- **Playwright-Standard Locators:** Prefer `getByRole`, `getByLabel`, and `getByAltText`; use verified IDs (`#myTable`, `#view_spartan_{id}`, `#edit_spartan_{id}`, `#delete_spartan_{id}`, `#total`, `#total_up_count`, `#caption`) for icon-only row actions and status counters.
- **Test Data & Cleanup:** `DataGenerator` generates `Sp<6-alnum>` prefixed names and `10`–`13` digit phone numbers; `seedSpartan` and `trackSpartan` in `fixtures/spartan.fixtures.ts` automatically delete created IDs via `DELETE /api/v2/spartans/{id}` in `afterEach` (tolerating `404`).
- **Environment & Commands:**
  - `npm run typecheck` (`tsc --noEmit`)
  - `npm test` (runs `api`, `ui`, `e2e`)
  - `npm run test:api` | `npm run test:ui` | `npm run test:e2e`
  - `npm run test:headed` | `npm run test:debug` | `npm run test:report`
  - **Note for sandboxed agents:** Network-dependent commands (`npm test`, `npm install`, `npx playwright install`) require network access outside the restricted sandbox if DNS (`ENOTFOUND`) is blocked.

---

## 7. Using & Extending the Agentic STLC Layer

1. Read `AGENTS.md` (loaded automatically by `agy`) and `HANDOFF.md` for Spartan app invariants.
2. Run `agy agents` to verify discovery of all 6 STLC agents, or launch the full 6-stage lifecycle via `agy --agent stlc-orchestrator` / the `test-automation-lifecycle` skill.
3. To enable automatic Stage 6 PR creation via `gh pr create`, initialize Git (`git init`), add a GitHub `origin` remote, and ensure `gh auth status` is authenticated (`npm run stlc:pr-check` verifies readiness).
