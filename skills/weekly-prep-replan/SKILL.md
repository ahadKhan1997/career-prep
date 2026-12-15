---
name: weekly-prep-replan
description: Replans Ahad's SDE interview-prep week in his "SDE Prep 2027" Google Sheet. It reviews the week just ended, writes next week's study blocks within the hours budget, adds verified cyber news (and monthly GenAI trends), and stamps last_replan. Use this whenever Ahad asks to plan or replan his prep week, says he's swamped, behind, ill, has an MSc deadline, got or lost a part-time job, or wants to move or skip study blocks. Also use it for the Sunday scheduled replan, and whenever the Weekly Plan tab needs rebuilding, even if he doesn't say "replan".
---

# Weekly prep replan

Ahad is preparing for SDE interviews (target 22 Aug 2027) alongside an MSc and part-time work. His whole system lives in one Google Sheet. The dashboard and the Claude Project read it, so a bad write shows up everywhere. The point of the replan is a week he can actually finish: an over-full plan he abandons is worse than a lighter one he completes.

**Sheet:** `SDE Prep 2027`, spreadsheet id `1GRXkq5FGC60LkhSczQGgc6Ax9Ktm9bjL-QNtYMbybqc`. Use the Google Sheets connector (`get_values`, `update_values`, `append_values`). Time zone is Europe/Dublin.

## Steps

### 1. Pick the week
Plan the Monday after today, unless he names a week. A Sunday-evening run plans the coming Monday. If he's replanning the current week mid-week ("I'm swamped"), use this week's Monday and today's date: ticked rows are kept as they are, and only the unticked rows from today on are rebuilt (see "Mid-week replans").

### 2. Snapshot the Sheet
Read every tab with `get_values` (range = the tab name, quoted if it has spaces, for example `'Weekly Plan'`). Tabs: Settings, Weekly Plan, DSA, System Design, OOP & LLD, Computer Networks, Cloud, Cyber Security, Cyber News, GenAI & Trends, SQL, MSc, Part-time, Networking (People), Companies, Weekly Review.

Save them as one JSON object, `{"<tab name>": values}`, with values exactly as returned (header row first), to a scratch file `snapshot.json`.

Copy every row of every tab, not a summary, and don't rebuild rows from memory or with generator code. The planner decides what to rewrite from what it sees, so a Weekly Plan row left out gets appended again as a duplicate. If the connector's results can't be saved straight to a file, write them out in full.

If he has told you something that changes a setting, write it to the Sheet first and mirror it in the snapshot, so the plan and the Sheet agree. Examples: he stopped or started part-time work (`Settings.parttime_status`: `none` / `employed`), new shifts (`Part-time` rows), or a new deadline (`MSc` row). Settings is a `key, value` tab; update the `value` cell on that key's row.

### 3. Run the planner
```
node <skill dir>/scripts/plan_week.mjs --snapshot snapshot.json --week <YYYY-MM-DD Monday> --today <YYYY-MM-DD> --out plan.json
```
It applies the planning rules deterministically and prints a one-line summary. `plan.json` holds:
- `rows`: the new week, with `task_id` = `w<YYYYMMDD>-<n>`;
- `review`: the week-just-ended row;
- `notes`: anything worth telling him (MSc half-budget, a track falling behind, assumed shift times, items with no free slot);
- `budgetMin`, `plannedMin`, `bonusMin`, `freeMin`;
- `writes`: the exact `update_values` / `append_values` calls.

Prefer the script to planning by hand. It maps columns by header name and never overwrites past weeks (the dashboard's streak depends on them). It also keeps the budget arithmetic exact, and getting any of these wrong by eye is easy. If Node isn't available, apply "Rules the planner applies" below by hand and keep to the same row format and `task_id` scheme.

**Before writing, check the counts.** The planner prints `Rows read per tab`, the data rows it saw in each tab. Compare them with the number of rows each `get_values` call returned, header excluded. If any differ, the snapshot is incomplete: rebuild it and rerun, and don't write anything until the counts match. The planner itself refuses a snapshot with a missing tab.

Read the planned rows before writing. Things to catch:
- a block he obviously can't do (for example during a shift he mentioned in chat but hasn't entered);
- an item that is already Done;
- an empty week when the budget isn't zero.

Fix the snapshot (add the shift, say), rerun, and don't hand-edit `plan.json`.

### 4. Write the plan
Apply every call in `writes` in order: `updates` with `update_values`, `appends` with `append_values`, each with the range and values given. If a call fails, stop. Report which writes landed so a rerun can finish the job; rerunning is safe because the script rewrites the same week's rows in place.

### 5. Cyber news: 3–5 rows, verified
Search the web for 3–5 notable security incidents or disclosures from the past 7 days. Prefer ones that teach a concept an SDE should know: auth flaws, supply chain, misconfigured cloud storage, ransomware entry points.

Open each source page and confirm the facts before writing. A news row is a claim he may repeat in an interview, so an unverified one does real harm. Skip anything you can't confirm rather than guessing.

Append the rows to `'Cyber News'!A1` in header order: `date, title, org, attack_type, lesson, source_url`.
- `date` is the incident or report date (YYYY-MM-DD).
- `lesson` is one line on the engineering takeaway.
- `source_url` must be an `https://` link to the article you read.
- Don't add a story that's already in the tab. Compare titles and URLs.

### 6. GenAI trends (first replan of each month)
If the planned week's Monday is in the first 7 days of the month, append 2–3 rows to `'GenAI & Trends'!A1` on what changed in GenAI last month. Good topics are model releases, agent tooling and anything hiring teams ask about.

Write the columns in header order:
- `id` = `ai-trend-<YYYYMM>-<n>`
- `category` = `Trend`
- `title`
- `link` (an `https://` source you opened)
- `difficulty` = `Easy`
- `status` = `To do`
- other columns blank

These rows join the GenAI queue, so later weeks schedule them.

### 7. Tell Ahad
Reply with five short lines:
1. Last week: done vs planned minutes and %; what was skipped.
2. Next week: planned minutes vs budget, and why if it's reduced (MSc, maintenance, assumed shifts).
3. The heaviest day and its first block.
4. Anything flagged in `notes` (a track behind, no free slot).
5. How many news rows were added (and trends, if any).

Keep it short: it arrives as a phone notification.

## Rules the planner applies (so you can explain them)
- Never plan more than the hours budget (`Settings.hours_budget`, default 14.5 h). Bonus rows don't count.
- Skipped items go back to their track's queue and appear once. They don't pile onto the next week.
- A week with an MSc deadline (a `MSc.due_date` in that week, status not Done) gets 50% of the budget.
- `parttime_status = none` → an optional ~4 h bonus list (`bonus = TRUE`, titles start "Bonus: "), not counted in progress.
- Employed but no shifts entered for the week → it assumes weekday evenings and weekends are shifts and says so in the review.
- DSA problems marked Done with confidence ≤ 2 come back as "Revisit:" blocks 7 and 21 days after `date_done`. A `revisit_date` set by hand is honoured too.
- Phase dates are fixed. If a track can't finish by the target date at this pace, it is trimmed, not overloaded, and the review row says so.
- MSc classes (`timetable_json`) are blocked, except during `breaks_json` ranges (`[{start, end, name}]`).
- Phases 1–2 give SQL about 1 h a week (Easy 30 min, Medium 45, Hard 60), taken from the networks/cloud share. When the SQL tab has nothing left To do, that hour goes back to the other tracks.
- Tuesday carries the biggest chunk (about 4–5 h).
- Every week includes a cyber concept, the news digest, a GenAI slot, networking and one review.
- Phase 3 (from 31 May) adds two timed mock interviews a week.
- Phase 4 (after 22 Aug, until `maintenance_end`): about 5 h of weak-problem revisits plus company prep, and no bonus list.

## Mid-week replans
When he's swamped mid-week, rows he already ticked Done must survive. Two options:
- Plan the *next* week as usual and leave this week alone. This is the usual answer; tell him what to drop this week instead.
- If he wants this week rebuilt, rerun with this week's Monday and `--today` set to today. Ticked rows stay kept exactly as they are and their minutes count toward the budget; their items and the weekly fixed tasks (news digest, networking, review) aren't added again; nothing is planned on days already gone. The unticked rows get new task ids, so a dashboard still showing the old plan says "This task changed, refresh" instead of ticking the wrong row. Don't edit the snapshot by hand.

## Setting MSc dates and breaks
When he pastes an assessment schedule, append rows to `MSc` (`module, assessment, type, due_date, weight, status`). Use `due_date` as YYYY-MM-DD and set `status` to `To do`.

Semester breaks go in `Settings.breaks_json` as a JSON array, for example `[{"start":"2026-12-19","end":"2027-01-11","name":"Christmas"}]`. Classes in `timetable_json` are ignored inside those dates.
