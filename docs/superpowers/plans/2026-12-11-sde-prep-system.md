# SDE Prep System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Ahad's 36-week SDE prep system: a Google Sheet (one tab per topic) as the source of truth, a polished dashboard published as a Claude page that reads and writes it and has a built-in Claude assistant, a Claude Project, a `weekly-prep-replan` skill and a Sunday scheduled replan.

**Architecture:** Plain ES-module JavaScript with no build step and no runtime npm dependencies. Pure logic lives in `src/data` and `src/domain` and is unit-tested with `node --test`. UI views in `src/ui` render from view-models. The page talks to Google Sheets only through the Claude page `mcp` capability (the viewer's Google Sheets connector), with a mock client for local development. Gemma 4 (Ollama, local) writes implementation bodies for tasks marked **[Gemma]**; Claude writes the tests, reviews, and takes over after two failed Gemma attempts.

**Tech Stack:** HTML/CSS/vanilla JS (ES2022 modules), Node ≥ 20 (`node --test`), Ollama + Gemma 4, Google Sheets connector, Claude page capabilities (`mcp`, `sample`, `desktop`), Claude scheduled tasks, Claude skills.

**Spec:** `docs/specs/2026-12-11-sde-prep-system-design.md`

## Global Constraints

- Repo root: `C:\Users\Ahad\Documents\Projects\Career Prep` (git init in Task 1).
- Spreadsheet title: `SDE Prep 2027`; spreadsheet time zone `Europe/Dublin`, locale `en_IE`.
- Tab names, exactly: `Settings`, `Weekly Plan`, `DSA`, `System Design`, `OOP & LLD`, `Computer Networks`, `Cloud`, `Cyber Security`, `Cyber News`, `GenAI & Trends`, `MSc`, `Part-time`, `Networking (People)`, `Companies`, `Weekly Review`.
- Status values, exactly: `To do`, `In progress`, `Done`, `Skipped`. Everything is seeded `To do` (Ahad is starting fresh).
- Dates: plan start `2026-12-14`; Phase 1 ends `2027-02-28`; Phase 2 ends `2027-05-30`; target `2027-08-22`; maintenance mode (5 h/week) until `2027-11-30`.
- Weekly budget: `14.5` h default (DSA 5, SD + OOP/LLD 3, Computer networks/cloud 2.5, GenAI 1.5, Professional networking 1, Cyber concept + news 1, Review 0.5). MSc deadline/exam week = 50% of the budget. Bonus list ≈ 4 h when part-time status is `none`.
- Timetable: Mon 14:00–18:00; Wed/Thu/Fri 09:00–13:00; Tuesday free. Part-time (when employed): weekday evenings + weekends.
- Content sizes: DSA ≈170, System Design ≈20 concepts + 12 case studies, OOP & LLD = SOLID + ≈10 patterns + ≈10 LLD problems, Computer Networks ≈15, Cloud ≈15 (AWS-first), Cyber Security ≈20, GenAI ≈12. One free resource link per item, `https://` only.
- Target companies seeded in `Companies`: Amazon, AWS, Google, Microsoft, Meta, Atlassian, Oracle, Qualcomm, D. E. Shaw, JPMorgan Chase, Stripe, Workday, LinkedIn, Intercom, TikTok.
- Gemma writes dashboard code only. Content, Sheet setup, planning, news and the skill are written by Claude.
- Map Sheet columns **by header name**, never by position.
- The assistant is Claude only, using the page's built-in Claude access (`sample`). Thinking levels are `low|medium|high`. No other AI providers and no API keys.

## Review Focus

1. **The Sheet is edited by hand** (columns reordered, extra columns added, blank rows). The dashboard still reads correctly because columns are mapped by header and blank rows are skipped. → test in Task 4.
2. **Dates come back as `dd/mm/yyyy`** (en_IE display) instead of ISO. They are parsed as the same day; `03/04/2027` is 3 April. → test in Task 4.
3. **The Sunday task rewrites `Weekly Plan` while the dashboard is open.** A tick re-reads the `task_id` column and writes the row it finds now. A missing id shows "This task changed, refresh" and writes nothing. → test in Task 5.
4. **The connector is unavailable** (`claude.use("mcp")` resolves `null`, auth denied, tool error). The page shows a clear "Can't reach your Google Sheet" banner, keeps the last data it loaded as read-only, and never shows a tick as saved when the write failed. → tests in Task 5 and Task 7.
5. **The week has no plan rows** (first visit, or the replan failed). Today and Week show "No plan for this week yet", with the date of the last replan from `Weekly Review`, not an empty grid. → test in Task 6.

6. **The page's Claude access is unavailable or busy** (`sample` is `null`, consent declined, `rate_limited`). The assistant panel explains why, never loops retries, and the rest of the dashboard keeps working. → test in Task 12.

---

### Task 1: Repo scaffold and Gemma delegation helper

**Files:**
- Create: `package.json` (`"type": "module"`, script `"test": "node --test"`), `.gitignore`, `README.md`
- Create: `tools/gemma.mjs`, `tools/gemma-system.md`
- Test: `test/tools/gemma.test.mjs`

**Interfaces:**
- Produces: `buildRequest({model, systemPrompt, taskSpec}) -> {model, messages, stream:false}`; `extractCode(responseText) -> string` (the first fenced code block, else the whole text trimmed); CLI `node tools/gemma.mjs --task <spec.md> --out <file> [--model <tag>]` POSTs to `http://localhost:11434/api/chat` and writes the extracted code.

- [ ] **Step 1:** Run `ollama list` and `ollama pull` for the largest Gemma 4 tag that runs on the RTX 4050 6 GB. Record it in `README.md` as `GEMMA_MODEL` (the CLI default reads `process.env.GEMMA_MODEL`).
- [ ] **Step 2: Write failing tests:**
  - `extractCode` returns the body of a ```` ```js ```` block;
  - it returns the trimmed text when there's no fence;
  - `buildRequest` puts the system prompt first and the task spec second, with `stream === false`.
- [ ] **Step 3:** Run `npm test`. Expected: FAIL (module not found).
- [ ] **Step 4:** Implement `tools/gemma.mjs`. Write `tools/gemma-system.md` telling Gemma:
  - ES modules only, no dependencies, no DOM access in `src/data` or `src/domain`,
  - export exactly the named signatures given,
  - return one code block.
- [ ] **Step 5:** Run `npm test` (PASS). Then a smoke call: `node tools/gemma.mjs --task tools/smoke.md --out tmp/smoke.js`, where the smoke spec asks for `export const add=(a,b)=>a+b`. Expected: the file exists and imports.
- [ ] **Step 6:** `git init`; commit `chore: scaffold repo and gemma helper`.

**Gemma workflow for every [Gemma] step that follows:**
1. Claude writes `tasks/<id>.md` containing the Interfaces block, the test file contents and the file path.
2. Run `node tools/gemma.mjs --task tasks/<id>.md --out <path>`, then `npm test`.
3. If the tests fail, rerun once with the failure output appended to the spec.
4. If they fail a second time, Claude writes the code.

---

### Task 2: Sheet schema and seed content

**Files:**
- Create: `src/schema.js`
- Create: `seed/<tab-slug>.csv`, one per tab. Slugs: `settings`, `weekly-plan`, `dsa`, `system-design`, `oop-lld`, `computer-networks`, `cloud`, `cyber-security`, `cyber-news`, `genai-trends`, `msc`, `part-time`, `networking-people`, `companies`, `weekly-review`.
- Test: `test/seed.test.mjs`

**Interfaces:**
- Produces: `TABS` (array of `{name, slug, headers}`) and `STATUS` (`['To do','In progress','Done','Skipped']`), exported from `src/schema.js`. The headers, exactly:
  - **Settings:** `key, value`. Keys:
    - dates: `start_date`, `phase1_end`, `phase2_end`, `target_date`, `maintenance_end`
    - hours: `hours_budget`, `maintenance_hours`, `bonus_hours`
    - part-time: `parttime_status` (`none`, or hours/week)
    - other: `timetable_json`, `breaks_json`, `last_replan`
  - **Weekly Plan:** `task_id, week_start, date, day, block, track, item_tab, item_id, title, est_min, status, bonus, notes`
  - **Topic tabs** (DSA, System Design, OOP & LLD, Computer Networks, Cloud, Cyber Security, GenAI & Trends): `id, category, title, link, difficulty, status, date_done, confidence, revisit_date, companies, notes`
  - **Cyber News:** `date, title, org, attack_type, lesson, source_url`
  - **MSc:** `module, assessment, type, due_date, weight, status`
  - **Part-time:** `date, start, end, notes`
  - **Networking (People):** `name, company, role, where_met, last_contact, next_step, next_date`
  - **Companies:** `company, interview_format, focus, status, notes`
  - **Weekly Review:** `week_start, planned_min, done_min, by_track_json, notes`

- [x] **Done 11 Dec 2026.** **Step 1: Write failing tests**:
  - every `TABS` entry has a seed CSV whose header row equals its `headers`;
  - topic-tab ids are unique per tab;
  - every `link`/`source_url` starts with `https://`;
  - every topic `status` is `To do`;
  - row counts within ±15% of the sizes in Global Constraints;
  - `Companies` contains the 15 target companies;
  - `Settings` holds the Global Constraints dates and `hours_budget = 14.5`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Claude authors the content.**
  - **DSA:** categories are patterns, and `companies` is filled where the problem is commonly reported for a target company. Include harder problems tagged for Google and D. E. Shaw.
  - **OOP & LLD:** extra items tagged for JPMorgan, Oracle and Atlassian.
  - **GenAI & Trends:** topics agents, RAG, MCP, evals and similar, with `category=Topic`.
  - **Weekly Plan:** seed week 1 only (`week_start 2026-12-14`), built from the default weekly mix.
  - **MSc:** leave empty apart from the header; Ahad pastes his schedule in Task 9.
  - **Cyber News:** seed it with the first 3–5 verified incidents from the last fortnight, each with its source URL.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: sheet schema and seed content`.

---

### Task 3: Create and fill the Google Sheet (done 11 Dec 2026, id in `config/sheet.json`)

**Files:**
- Create: `config/sheet.json` (`{"spreadsheetId": "...", "url": "..."}`)
- Create: `tools/csv-to-rows.mjs`
- Test: `test/tools/csv.test.mjs`

**Interfaces:**
- Consumes: `TABS` and the seed CSVs.
- Produces: `config/sheet.json`. `parseCsv(text) -> string[][]` (RFC 4180: quoted commas, quoted newlines, `""` escapes).

- [ ] **Step 1: Write failing tests** for `parseCsv`: a quoted comma, a quoted newline, an escaped quote, and a trailing newline (which yields no extra row).
- [ ] **Step 2:** Implement it, run `npm test` (PASS), and commit.
- [ ] **Step 3:** Using the connectors:
  1. Create the spreadsheet: `Google_Drive.create_file`, title `SDE Prep 2027`, contentMimeType `application/vnd.google-apps.spreadsheet`.
  2. `update_spreadsheet` with:
     - `updateSpreadsheetProperties` (timeZone `Europe/Dublin`, locale `en_IE`),
     - `addSheet` for each tab in `TABS` order, then delete the default sheet,
     - `frozenRowCount 1` on every tab,
     - `setDataValidation ONE_OF_LIST` with `STATUS` on each status column.
  3. Write each tab with `update_values` at `'<Tab>'!A1`.
  4. Save the id and URL to `config/sheet.json`.
- [ ] **Step 4: Verify.** `get_values` for `'<Tab>'!A1:Z` on every tab returns the same row count as its CSV, and the header row matches `TABS`.
- [ ] **Step 5:** Commit `chore: create SDE Prep 2027 sheet`. Send Ahad the Sheet link.

---

### Task 4: Row mapping and date parsing [Gemma]

**Files:**
- Create: `src/data/rows.js`
- Test: `test/data/rows.test.mjs`

**Interfaces:**
- Produces:
  - `rowsToObjects(values: string[][]) -> {rowNumber:number, ...fields}[]`: header from row 1; `rowNumber` is the 1-based Sheet row; fully blank rows are skipped; unknown columns are kept.
  - `columnLetter(index0:number) -> string`
  - `cellRange(tab:string, headers:string[], field:string, rowNumber:number) -> string`, e.g. `'Weekly Plan'!K7`
  - `parseDate(s:string) -> 'YYYY-MM-DD' | null`: accepts `YYYY-MM-DD` and `dd/mm/yyyy`.
  - `todayIso(now:Date, tz='Europe/Dublin') -> string`

- [ ] **Step 1: Write failing tests:**
  - columns in a different order map to the same objects (Review Focus 1);
  - a blank row in the middle is skipped and `rowNumber`s still match the Sheet;
  - short rows map missing fields to `''`. The Sheets API omits trailing blank cells, so a row like `['dsa-001','Arrays & Hashing','Contains Duplicate','https://…','Easy','To do']` gives `companies === ''`;
  - `columnLetter(0)==='A'`, `columnLetter(26)==='AA'`;
  - `cellRange('Weekly Plan', headers, 'status', 7)==="'Weekly Plan'!K7"` with the Task 2 headers;
  - `parseDate('03/04/2027')==='2027-04-03'` (Review Focus 2);
  - `parseDate('2027-04-03')==='2027-04-03'`;
  - `parseDate('soon')===null`;
  - `todayIso(new Date('2026-12-13T23:30:00Z'))==='2026-12-13'`.
- [ ] **Step 2:** Run it. Expected: FAIL. **Step 3:** Gemma implements. **Step 4:** Run it. Expected: PASS. **Step 5:** Commit.

---

### Task 5: Sheets client (live + mock)

**Files:**
- Create: `src/data/sheetsClient.js`, `mock/sheet.json`
- Test: `test/data/sheetsClient.test.mjs`

**Interfaces:**
- Consumes: `rowsToObjects` and `cellRange` (Task 4); `config/sheet.json`.
- Produces: `createSheetsClient({mcp, spreadsheetId}) -> client` and `createMockClient(data) -> client`. Both return the same shape:
  - `readTab(name) -> Promise<{headers:string[], rows:object[]}>`
  - `readAll() -> Promise<Record<tabName, {headers, rows}>>`
  - `setTaskStatus(taskId, status, today) -> Promise<{ok:true}|{ok:false, reason:'missing'|'unavailable'|'error'}>`. It re-reads the `task_id` column, writes `status`, and when `item_tab`/`item_id` are set and the status is `Done`, also writes the topic row's `status` and `date_done`.
  - `addShift({date,start,end,notes}) -> Promise<{ok:boolean, reason?}>`: `append_values` to `'Part-time'!A1`.
- Calls go through `mcp.callTool('Google Sheets', 'get_values'|'update_values'|'append_values', {spreadsheetId, range, values?})`. Results are read from `result.payload`.

- [ ] **Step 1: Write failing tests** with a fake `mcp`:
  - `setTaskStatus` writes to the row where the id is *now*, after the fake reorders the rows between read and write (Review Focus 3);
  - a missing id returns `{ok:false, reason:'missing'}` with no write;
  - `mcp === null` returns `{ok:false, reason:'unavailable'}`;
  - a rejected `callTool` returns `{ok:false, reason:'error'}` (Review Focus 4);
  - `Done` on a task with `item_tab='DSA'`, `item_id='dsa-001'` updates both rows;
  - the mock client passes the same tests.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Claude implements (connector calls are not delegated to Gemma). Use `describeTool`/`listTools` to confirm the argument names `spreadsheetId`, `range` and `values` before finalising. Export `mock/sheet.json` from the seed CSVs (header + rows per tab).
- [ ] **Step 4:** Run it. Expected: PASS. **Step 5:** Commit.

---

### Task 6: Domain logic (view-models) [Gemma]

**Files:**
- Create: `src/domain/progress.js`, `src/domain/schedule.js`, `src/domain/phase.js`
- Test: `test/domain/*.test.mjs`

**Interfaces:**
- Consumes: the `readAll()` shape (Task 5); `parseDate` (Task 4).
- Produces:
  - **progress.js:**
    - `trackProgress(all) -> [{tab, done, total, pct}]` for the 7 topic tabs; `Skipped` is excluded from `total`.
    - `dsaBreakdown(dsaRows) -> {byCategory:[{category,done,total}], byDifficulty:{Easy,Medium,Hard}}`
    - `streak(planRows, todayIso) -> number`: consecutive days up to today (or up to yesterday if nothing is done yet today) with at least one `Done` task.
  - **schedule.js:**
    - `todayTasks(planRows, todayIso) -> rows[]`
    - `weekGrid(all, weekStartIso) -> {days:[{date, dayName, isTuesday, blocks:[{start,end,kind:'class'|'shift'|'study'|'break', title, taskId?, status?}]}], empty:boolean, lastReplan:string|null}`
      - Classes come from `timetable_json` unless the date falls in `breaks_json`.
      - Shifts come from `Part-time`.
      - Study blocks come from plan rows (bonus rows flagged).
      - `empty` is true when the week has no plan rows (Review Focus 5).
    - `upcomingDeadlines(mscRows, todayIso, days=21) -> rows[]`, sorted by due date.
  - **phase.js:**
    - `currentPhase(settings, todayIso) -> {number:1|2|3|4, name, daysToTarget}`. Phase 4 is "Maintenance" after `target_date` until `maintenance_end`.

- [ ] **Step 1: Write failing tests** with the spec's values:
  - `currentPhase` on `2027-02-28` → 1; on `2027-03-01` → 2; on `2027-05-31` → 3; on `2027-08-23` → 4;
  - `daysToTarget` on `2026-12-14` → 251;
  - `weekGrid` for week `2026-12-14` with the default timetable shows a Mon 14:00–18:00 class and none on Tuesday (`isTuesday` true);
  - a date inside a break shows no class;
  - a week with no plan rows → `empty === true` and `lastReplan` taken from `Settings`;
  - `streak` across a gap returns the run after the gap;
  - `trackProgress` excludes `Skipped` from the total.
- [ ] **Step 2:** Run it. Expected: FAIL. **Step 3:** Gemma implements one file at a time. **Step 4:** Run it. Expected: PASS. **Step 5:** Commit.

---

### Task 7: Dashboard UI [Gemma, with Claude-set design direction]

**Files:**
- Create: `index.html`, `styles/app.css`, `src/app.js`
- Create: `src/ui/today.js`, `src/ui/week.js`, `src/ui/progress.js`, `src/ui/deadlines.js`, `src/ui/news.js`, `src/ui/header.js`, `src/ui/shiftForm.js`, `src/ui/banner.js`
- Test: `test/ui/escape.test.mjs`

**Interfaces:**
- Consumes: the Task 5 client and the Task 6 view-models.
- Produces: each `src/ui/*.js` exports `render(el: HTMLElement, vm, actions)`. `actions` is `{onToggle(taskId, status), onAddShift(shift)}`. `src/ui/escape.js` exports `escapeHtml(s)`.
- `src/app.js` boots with `createMockClient` when `location.protocol === 'file:'` or `?mock=1`. Otherwise it uses `await claude.use('mcp')`; when that is `null` it shows the banner.

- [ ] **Step 1: Claude sets the visual direction** using the frontend-design skill (palette, type, layout of the panels), written into `tasks/ui-direction.md` for Gemma. Panels:
  - Header: phase, countdown to 22 Aug 2027, streak
  - Today
  - This week grid (Tuesday highlighted)
  - Progress per track, with DSA by pattern and difficulty
  - MSc deadlines
  - Latest cyber news and AI trends (links open in a new tab)
  - Add-shift form
- [ ] **Step 2: Write failing tests:**
  - `escapeHtml('<b>&"\'')` → `&lt;b&gt;&amp;&quot;&#39;`;
  - the news panel never sets `innerHTML` from Sheet text (a grep test on `src/ui/*.js`: no `innerHTML` with template interpolation unless wrapped in `escapeHtml`);
  - only `https://` links render as anchors.
- [ ] **Step 3:** Gemma writes each view from the direction file. Claude reviews each against the direction and fixes it.
- [ ] **Step 4:** A tick calls `onToggle`. The UI shows "saving…" and changes to done only on `{ok:true}`. On failure it reverts and shows the banner reason (Review Focus 4). Cover this with a unit test on a small `toggleController(client)` in `src/app.js` that has a fake client.
- [ ] **Step 5:** `npm test` passes. Open `index.html?mock=1` locally and check the panels render with mock data.
- [ ] **Step 6:** Commit `feat: dashboard UI`.

---

### Task 8: Publish the dashboard as a Claude page

**Files:**
- Modify: `config/sheet.json` (inlined at publish as `window.SHEET_ID` in `index.html`)
- Create: `docs/publish.md` (artifact slug + version notes)

- [ ] **Step 1:** Publish `index.html`, `styles/` and `src/` with the publish-files tool. Title `SDE Prep 2027`, icon `chart`.
- [ ] **Step 2:** Declare capabilities:
  - `{mcp:{servers:[{server:'Google Sheets', tools:['get_values','update_values','append_values']}]}, desktop:{}}`
  - Task 12 extends this declaration with `sample`.
- [ ] **Step 3: Verify against the real Sheet:**
  - the page loads the real data;
  - ticking a seeded week-1 task writes `Done` to `Weekly Plan`, which `get_values` confirms; untick it again afterwards;
  - adding a test shift appends a row; delete it by hand afterwards.
  - Check the visuals with the artifact-emulator skill (desktop and mobile widths).
- [ ] **Step 4:** Record the slug in `docs/publish.md`, commit, and send Ahad the page link plus the "install as desktop app" note.

---

### Task 9: `weekly-prep-replan` skill

**Files:**
- Create: `skills/weekly-prep-replan/SKILL.md`, `skills/weekly-prep-replan/evals/<case>/…` (skill-creator format)

**Interfaces:**
- Consumes: the Sheet schema (Task 2) and `config/sheet.json`.
- Produces: a skill that, given the spreadsheet id:
  1. reads `Settings`, `Weekly Plan`, the topic tabs, `MSc` and `Part-time`;
  2. writes `Weekly Review` for the week just ended;
  3. replaces next week's `Weekly Plan` rows, with `task_id` = `w<YYYYMMDD>-<n>`;
  4. appends 3–5 `Cyber News` rows (verified, source URL required);
  5. in the first week of each month, appends `GenAI & Trends` rows with `category=Trend`, each with a source link;
  6. updates `Settings.last_replan`.

  It applies section 5.5 of the spec verbatim, plus the DSA revisits at +7 and +21 days for `confidence ≤ 2`, and the Phase 4 maintenance rule.

- [ ] **Step 1:** Draft SKILL.md with the skill-creator skill.
- [ ] **Step 2:** Write 3 eval cases with fixture snapshots:
  - (a) a normal week, 60% done;
  - (b) the next week has an MSc deadline → total `est_min` ≤ 50% of `hours_budget × 60`;
  - (c) `parttime_status=none` → the bonus rows sum to about 240 min and are marked `bonus=TRUE`.
  - Assertions for all three: next week's total non-bonus `est_min` ≤ `hours_budget × 60`; every news row has an `https://` `source_url`; skipped items don't appear twice.
- [ ] **Step 3:** Run the evals, review them with Ahad, and iterate.
- [ ] **Step 4:** Deliver the skill with the proposal card. Commit.
- [ ] **Step 5:** Ask Ahad to paste his MSc assessment schedule. Fill `MSc`, and set `breaks_json` for Christmas and the summer.

---

### Task 10: Claude Project files

**Files:**
- Create: `project/instructions.md`, `project/knowledge/syllabus.md` (generated from the seed CSVs), `project/knowledge/timetable-and-rules.md`

- [ ] **Step 1:** Write the instructions. They cover:
  - Ahad's background and goal;
  - the Sheet link;
  - always reading the Sheet before advising;
  - starting mock interviews in Phase 3 when asked (timed: DSA 45 min, system design 45 min, behavioural 30 min), and logging each as a `Weekly Plan` row with score and notes;
  - giving links as clickable links;
  - using the `weekly-prep-replan` skill when he says he's swamped.
- [ ] **Step 2:** Generate the syllabus from the CSVs with a small script, `tools/syllabus.mjs`. Test: every seed row appears once.
- [ ] **Step 3:** Ahad creates the Project `SDE Prep 2027` in Claude and uploads the three files (a manual step; Claude gives click-free copy-paste text). Commit.

---

### Task 11: Sunday scheduled replan

- [ ] **Step 1:** Create the scheduled task:
  - name: `Weekly SDE prep replan`
  - schedule: `CRON_TZ=Europe/Dublin 40 19 * * 0`
  - the prompt is self-contained: the spreadsheet id; "use the weekly-prep-replan skill"; a short copy of the section 5.5 rules in case the skill isn't loaded; and an instruction to send Ahad a 5-line summary
  - push notification on.
- [ ] **Step 2:** Fire it once manually. Verify that week 2 (`2026-12-21`) rows exist, `Weekly Review` has a week-1 row, `Cyber News` grew by 3–5 rows with sources, and `Settings.last_replan` updated.
- [ ] **Step 3:** Tell Ahad which approval setting the task got. Commit `docs: scheduled replan notes` in `docs/publish.md`.

---

### Task 12: Dashboard AI assistant panel, Claude only [Gemma for UI, Claude for wiring]

**Files:**
- Create: `src/ai/modes/*.md` (explain-dsa, mock-interviewer, system-design-reviewer, cyber-news-explainer, general), `src/ai/modes.js`, `src/ai/claudeChat.js`, `src/ai/tools.js`, `src/ui/assistant.js`
- Test: `test/ai/*.test.mjs`

**Interfaces:**
- Consumes: `client.setTaskStatus` and `readAll` (Task 5); `todayTasks` and `trackProgress` (Task 6).
- Produces:
  - `loadModes() -> [{id, title, instructions}]`, from the mode files.
  - `buildPrompt({mode, contextText, history, question}) -> messages[]`, ending on the user turn.
  - `claudeChat({sample, model, effort, messages, tools, onText, signal}) -> {text, modelApplied}`. It calls `sample(messages, {model, effort, tools, onText, signal, cache:false})` and falls back to `modelTier` when the model is unusable.
  - `sheetTools(client) -> [{name:'get_today_tasks'|'get_progress'|'mark_task_done', description, inputSchema, execute}]`
  - Chat history in `localStorage` key `sdeprep.chat.v1`, wrapped in try/catch.

- [ ] **Step 1: Write failing tests:**
  - `buildPrompt` ends on a user turn and includes the mode instructions and the context;
  - `sample === null` hides the panel's input and shows "Claude isn't available here"; the other panels still render (Review Focus 6);
  - a `rate_limited` rejection from `sample` shows "Claude is busy, try again shortly" with no retry loop;
  - `mark_task_done.execute` calls `setTaskStatus(id,'Done',today)` and returns `{ok}`;
  - assistant text is rendered with `textContent` or `escapeHtml` only.
- [ ] **Step 2:** Run it. Expected: FAIL. **Step 3:** Claude writes `src/ai/*.js` and the mode files; Gemma writes `src/ui/assistant.js` from the direction file. The panel has a model picker, a thinking-level picker (low/medium/high), a mode picker, streaming output, stop, and "copy".
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Re-declare the capabilities (declare first, then publish):
  - `{mcp:{servers:[{server:'Google Sheets', tools:['get_values','update_values','append_values']}]}, sample:{}, desktop:{}}`
  - Then republish.
- [ ] **Step 6: Verify:**
  - answers stream on both phone and laptop;
  - switching the thinking level changes what's sent, and the shown model matches `modelApplied`;
  - "mark today's DSA done" from chat updates the Sheet.
- [ ] **Step 7:** Commit `feat: dashboard AI assistant`.
