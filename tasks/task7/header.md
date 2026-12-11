# Task 7: src/ui/header.js

`render(el, vm)` where `vm = {greeting, name, phase: {number, name, daysToTarget}, streak, source}`; `source` is `'live' | 'mock' | 'offline'`.

Structure (class names exact):
- `div.topbar` containing:
  - `div.greeting` → `span.greeting__hello` with text `greeting + ', '`, then `strong.greeting__name` with `name`.
  - `div.topbar__meta` containing:
    - `span.phase-pill` with text `'● Phase ' + phase.number + ' · ' + phase.name`
    - `span.countdown` → `b.countdown__num` with `String(phase.daysToTarget)`, then the text `' days to 22 Aug'`
    - `span.streak-chip` with text `'🔥 ' + streak + ' day streak'`
    - `span` with classes `source-dot` and `'source-dot--' + source`, `attrs: {title: ..., 'aria-label': ...}` where the label is `'Live Google Sheet'` for live, `'Sample data'` for mock, `"Offline: showing last loaded data"` for offline.
