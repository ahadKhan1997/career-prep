# Task 7: src/ui/progress.js

`render(el, vm)` where
`vm = {tracks: [{tab, done, total, pct}], dsa: {byCategory: [{category, done, total}], byDifficulty: {Easy:{done,total}, Medium:{done,total}, Hard:{done,total}}}, stats: {hoursDone, dsaSolved, streak, planPct}}`.

Structure (class names exact):
- `div.section-head` → `h2.section-title` `'Your statistics'`.
- `div.stats`:
  - `div.ring` containing an SVG ring built with `s`: `s('svg', {attrs: {viewBox: '0 0 120 120', class: 'ring__svg', 'aria-hidden': 'true'}}, s('circle', {attrs: {class: 'ring__track', cx: 60, cy: 60, r: 52}}), s('circle', {attrs: {class: 'ring__value', cx: 60, cy: 60, r: 52, 'stroke-dasharray': C, 'stroke-dashoffset': C * (1 - planPct / 100)}}))` with `C = 2 * Math.PI * 52`; then `div.ring__label` → `b.ring__num` `String(stats.hoursDone)` + `span.ring__unit` `'hours studied'`.
  - `ul.badges` with three `li.badge`, each `b.badge__num` + `span.badge__label`: (`String(dsaSolved)`, `'DSA solved'`), (`String(streak)`, `'day streak'`), (`planPct + '%'`, `'of plan done'`).
- `ul.track-list`: one `li.track` per track: `span.track__thumb` (attrs `{'data-track': tab}`), `span.track__name` (tab), `span.track__pct` (`pct + '%'`), and a bar `div.bar` with `attrs: {role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': tab + ' progress'}` containing `span.bar__fill` with `style: {width: pct + '%'}`.
- `div.dsa`: `h3.subhead` `'DSA by pattern'`, then `ul.dsa-cats` with one `li.dsa-cat` per category: `span.dsa-cat__name` (category) and `span.dsa-cat__count` (`done + '/' + total`). Then `h3.subhead` `'By difficulty'` and `ul.dsa-diff` with `li` for Easy, Medium, Hard (classes `diff` and `'diff--' + name.toLowerCase()`), each with text `name + ' ' + done + '/' + total`.
