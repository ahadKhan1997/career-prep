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
