# Dashboard publish record

- **Page:** SDE Prep 2027, https://claude.ai/artifact/HHLjeZWpf38c9G83TAdVEx (private to Ahad)
- **Slug:** `83da47fc-3e2d-4de1-b4fa-723002200189`
- **Published from files:** `index.html`, `styles/app.css`, `mock/sheet.json`, everything under `src/`. Republish changed files with `publish_files` (patch mode) using the slug and the live version.
- **Capabilities:** `mcp` → Google Sheets (`get_values`, `update_values`, `append_values`); `desktop` (install as a desktop app from the Claude desktop app). Task 12 adds `sample`.
- **Sheet:** `config/sheet.json` (id is inlined in `index.html` as `window.SHEET_ID`).

## Addresses

- Tabs: `#home`, `#tasks`, `#news`, `#deadlines`, `#jobs`.
- Pin "today" for testing a given day: `#tasks-2026-12-14` (works live; ticks then write that date as `date_done`).
- Local preview with sample data: `python -m http.server 8123`, then `http://localhost:8123/?mock=1&date=2026-12-14`.

## Versions

| Version | Change |
|---|---|
| 1797003964-1be8 | First publish (five tabs) |
| 1797003975-d817 | Capabilities declared |
| 1797004307-5e3c | Date pin via tab hash |

## Live verification (11 Dec 2026)

- Page loads the real Sheet (live dot green, phase and countdown from `Settings`).
- Add shift: Ahad added 12 Dec 08:00–20:00 "shop"; it appended to `Part-time` in header order. Real shift, kept.
- Tick (pinned to 14 Dec): both Monday tasks → `Weekly Plan` K2:K3 `Done`; linked `DSA` dsa-001 and `Computer Networks` cn-001 → `Done` with `date_done` 2026-12-14. Restored all to `To do` and cleared `date_done` afterwards.

## Scheduled replan (Task 11)

- **What:** cloud scheduled task "Weekly SDE prep replan", id `trig_01PfYWqMNoqq1WKfNat6dk7a` (https://claude.ai/code/routines/trig_01PfYWqMNoqq1WKfNat6dk7a).
- **When:** `CRON_TZ=Europe/Dublin 40 19 * * 0`, every Sunday at 19:40 Dublin time. It runs in Anthropic's cloud, so the laptop can be off.
- **Runs on:** model `claude-sonnet-5-5`, environment Default (`env_01MgFAGtbKdNXV226eQvfZdy`).
- **Repo:** a clone of the private repo https://github.com/ahadKhan1997/career-prep. It reads `skills/weekly-prep-replan/SKILL.md` and runs `plan_week.mjs` from it, so **push to `main` after changing the skill** or the task keeps using the old version.
- **Connectors:** Google Sheets only. The server had attached every account connector; I narrowed it because the run reads web pages, so Gmail and Drive shouldn't be reachable from it.
- **Tools:** Bash, Read, Write, Edit, Glob, Grep, WebSearch and WebFetch, with no permission prompts. It is told not to commit or push.
- **Week picked:** the first Monday after the run date (`plan_week.mjs` without `--week`). A Sunday run plans the next day's week; running it by hand mid-week plans the following week.
- **Prerequisites (done 12 Dec 2026):** GitHub connected on claude.ai, and the Claude GitHub app installed with access to `career-prep`.
- **Change or delete:** edit or pause it at the link above. Deleting is only possible in the claude.ai UI.

### Test run, 12 Dec 2026 (session `cse_017yHuRxLRUySbWRek7WVEGc`)
- Read all 15 tabs through the Sheets connector and ran `plan_week.mjs`, which picked the 14 Dec week because the run was on a Saturday. It rewrote the 16 seeded "To do" rows in place, appended 1 row, and set `last_replan` = 2026-12-12. I checked the Sheet afterwards: 17 rows, 870 of 870 non-bonus minutes and 210 bonus minutes. No Weekly Review row was written, because there was no earlier week. A push notification was sent.
- **News: 0 rows.** The Default cloud environment's network allowlist blocks news sites (thehackernews.com didn't resolve), and the run correctly refused to add unverified rows. To fix it, give the environment network access to news sites in its settings on claude.ai/code.
- The cloud run can't save connector results to disk, so it rebuilt `snapshot.json` by retyping the values it read. That worked here, but on a large Sheet a mistyped title could slip into the plan.

### Rerun, 12 Dec 2026 (session `cse_017yHuRwK5M4zKWLakHWBUEa`)
- News: still 0 rows. thehackernews.com and www.esecurityplanet.com still don't resolve, so the environment's network access hasn't been widened yet.
- Bug found: the run left the existing Weekly Plan rows out of its retyped snapshot, so its plan would have appended the 17 rows a second time. The run noticed and wrote nothing. Fixed: `plan_week.mjs` now refuses a snapshot with a missing tab or header and prints the rows it read per tab. SKILL.md requires those counts to match the `get_values` results before anything is written.
- The run flagged a shop shift on 12 Dec in `Part-time` while `parttime_status` is `none`.

### Rerun with full network, 12 Dec 2026 (session `cse_017yHuRxgNHNoQHY4J3ZPRgW`)
- The task now uses environment `env_01Tck4hUMoPCEo1PNCXYcvJT`, which Ahad created with Full network access. The web UI also gave runs a branch, `claude/compassionate-planck`, but the prompt still forbids pushing.
- Snapshot complete: the planner's row counts matched the Sheet (Weekly Plan 17, DSA 172, ...). The plan was identical to the 14 Dec week already in the Sheet, so nothing in the plan changed.
- **Cyber News went from 5 to 9 rows** (all https, dated 11–12 Dec): Vite dev-server RCE, the GitHub supply-chain breach, GitLab's hidden AI-agent instructions, and NemesIIS stealing ASP.NET machine keys.
- Not yet exercised: the Weekly Review row and planning week 2. The first run that does both is Sunday 20 Dec at 19:40, after the first real week.
