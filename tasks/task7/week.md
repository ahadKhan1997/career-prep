# Task 7: src/ui/week.js

`render(el, vm)` where `vm = {today, empty, lastReplan, days: [{date, dayName, isTuesday, blocks: [{start, end, kind, title, taskId?, status?, bonus?}]}]}`; `kind` is `'class' | 'shift' | 'study' | 'break'`.

Structure (class names exact):
- `div.section-head` → `h2.section-title` `'This week'`.
- If `vm.empty`: `p.week__empty` with `'No plan for this week yet. Last replan: ' + (vm.lastReplan || 'never') + '.'` (the days are still shown below).
- `div.week-scroller` with one `article` per day. Its classes: `day`, plus `is-tuesday` when `isTuesday`, plus `is-today` when `date === vm.today`. Inside:
  - `header.day__head` → `span.day__name` (dayName), `span.day__date` (the day of month, e.g. `'14'` from `'2026-12-14'`; use `String(Number(date.slice(8)))`). When `isTuesday` also `span.day__badge` `'Free day'`.
  - `ul.day__blocks`: one `li` per block with classes `block`, `'block--' + kind`, plus `is-done` when `status === 'Done'`, plus `is-bonus` when `bonus`. Inside: `span.block__time` `start + '–' + end` (en dash), `span.block__title` with title, and for bonus blocks `span.block__tag` `'bonus'`.
  - when a day has no blocks: `li.block.block--none` with text `'Free'`.
