# Task 7: src/ui/today.js

This is the big "hero" card. `render(el, vm, actions)` where
`vm = {date, readOnly, empty, lastReplan, tasks: [{taskId, title, track, block, estMin, status, saving}]}` and `actions.onToggle(taskId, status)`.

Structure (class names exact):
- `p.hero__kicker` with text `"TODAY'S FOCUS"`.
- If `vm.empty`: `h2.hero__title` `'No plan for this week yet'` and `p.hero__sub` `'Last replan: ' + (vm.lastReplan || 'never') + '. The Sunday replan fills this in.'`. No list.
- Else if `vm.tasks.length === 0`: `h2.hero__title` `'Nothing planned today'` and `p.hero__sub` `'Enjoy the break, or pull a bonus item from the week.'`.
- Else: `h2.hero__title` with the first task's title, `p.hero__sub` with `tasks.length + ' tasks · ' + formatMinutes(total estMin)` where `formatMinutes(90)` is `'1h 30m'`, `formatMinutes(60)` is `'1h'`, `formatMinutes(45)` is `'45m'` (estMin may be a string: use `Number(x) || 0`). Then `ul.task-list` (`attrs: {'aria-live': 'polite'}`) with one `li.task` per task (add class `is-done` when status is `'Done'`, `is-saving` when saving):
  - `label.task__label` containing an `input` made with `h('input', {type: 'checkbox', checked: status === 'Done', disabled: saving || vm.readOnly, attrs: {'aria-label': 'Mark ' + title + ' done'}, on: {change: (e) => actions.onToggle(taskId, e.target.checked ? 'Done' : 'To do')}})`, then `span.task__title` with title.
  - `span.task__meta` with `track + ' · ' + block`.
  - when saving: `span.task__state` with text `'saving…'` (the single character …).
