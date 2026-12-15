# Timetable, weekly mix and planning rules

Settings live in the Sheet's `Settings` tab. If a value there differs from this file, the Sheet wins.

## Fixed time
- **MSc classes** (`timetable_json`): Mon 14:00–18:00; Wed, Thu and Fri 09:00–13:00; Tuesday free. Study blocks keep 30 min clear before a class and 60 min after.
- **Semester breaks** (`breaks_json`, for example Christmas and summer) cancel classes, freeing those blocks for prep.
- **Part-time work** (`parttime_status`: `none` / `employed`): shifts are entered on the dashboard ("+ add shift") into the `Part-time` tab. If he's employed and no shifts are entered for a week, assume weekday evenings and weekends are taken and say so.

## Study windows
Weekdays 09:30–13:00, 14:00–18:00 and 19:00–21:00 (minus classes and shifts); Saturday 10:00–13:00 and 14:00–17:00; Sunday 10:00–12:30. 15-minute gaps between blocks.

## Default weekly mix (≈14.5 h, `hours_budget`)
| Track | Hours |
|---|---|
| DSA | 5 |
| System design + OOP/LLD | 3 |
| Computer networks / cloud | 1.5 (2.5 once SQL is finished) |
| SQL (Phases 1–2, until the `SQL` tab is done) | 1 |
| Professional networking | 1 |
| GenAI & trends | 1.5 |
| Cyber concept + news digest | 1 |
| Weekly review | 0.5 |

SQL items are sized by difficulty (Easy 30 min, Medium 45, Hard 60), so about two a week; the 25 items take roughly 12 weeks. Tuesday carries the most (about 4–5 h). Every week has a cyber concept, the news digest, a GenAI slot, a networking block and one review.

## Phases
| Phase | Dates | Focus |
|---|---|---|
| 1. Foundations | 14 Dec 2026 – 28 Feb 2027 | DSA patterns easy→medium; OOP, SOLID and core patterns; networking and cloud fundamentals; system design basics; SQL from scratch (basics → joins → aggregation → window functions → indexes and query plans) |
| 2. Core | 1 Mar – 30 May 2027 | DSA medium (some hard); system design case studies; LLD problems; deeper cloud; GenAI |
| 3. Interview mode | 31 May – 22 Aug 2027 | timed mixed sets, 1–2 mock interviews a week, weak-spot revision, company-specific prep, behavioural stories |
| 4. Maintenance | 23 Aug – 30 Nov 2027 | ~5 h/week: weak DSA problem revisits plus prep for live interviews; no bonus list |

## Replan rules
1. Never plan more than the hours budget. Bonus rows don't count.
2. Skipped items go back to their track's queue and appear once; they don't pile onto next week.
3. A week with an MSc deadline or exam gets 50% of the budget.
4. When `parttime_status` is `none`, add an optional ~4 h bonus list (`bonus = TRUE`, titles start "Bonus: ") that isn't counted in progress.
5. DSA spaced repetition: problems done with confidence ≤ 2 (of 3) come back about 7 and 21 days after `date_done`.
6. Phase end dates are fixed. If a track falls behind, trim it rather than overload later weeks, and say so in the `Weekly Review` row.
7. Never rewrite rows he has already ticked (status other than "To do"), and never plan into days that have passed.
8. Cyber news: 3–5 verified items a week, each with an `https://` source you opened. In the first week of each month, add GenAI trend rows (`category = Trend`) with sources.

## Target companies
Amazon, AWS, Google, Microsoft, Meta, Atlassian, Oracle, Qualcomm, D. E. Shaw, JPMorgan Chase, Stripe, Workday, LinkedIn, Intercom, TikTok, plus other major employers hiring SDEs in Ireland. Google and D. E. Shaw get harder DSA in Phases 2–3; JPMorgan, Oracle and Atlassian get extra OOP/LLD weight. Details are in the `Companies` tab and `syllabus.md`.
