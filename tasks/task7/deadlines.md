# Task 7: src/ui/deadlines.js

`render(el, vm)` where `vm = {items: [{module, assessment, type, dueDate, daysLeft, weight}]}`.

Structure (class names exact):
- `div.section-head` → `h2.section-title` `'MSc deadlines'`.
- If no items: `p.empty` `'No MSc deadlines in the next 3 weeks.'`.
- Else `ul.deadline-list` with one `li` per item, classes `deadline` plus `is-soon` when `daysLeft <= 7`:
  - `span.deadline__module` (module), `span.deadline__what` (`assessment + ' · ' + type + (weight ? ' · ' + weight : '')`),
  - `span.deadline__due` with `daysLeft === 0 ? 'today' : daysLeft === 1 ? 'tomorrow' : 'in ' + daysLeft + ' days'`, and `attrs: {title: dueDate}`,
  - a bar `div.bar` containing `span.bar__fill` with `style: {width: Math.max(4, Math.round((21 - Math.min(daysLeft, 21)) / 21 * 100)) + '%'}`.
