# Task 7: styles/app.css

Write the whole stylesheet `styles/app.css` for the dashboard. Plain CSS only (custom properties, grid, flexbox). No frameworks, no @import except none needed (fonts are linked in index.html). Reply with one ```css code block.

Follow the visual direction below exactly: the colour tokens as `:root` custom properties, Bebas Neue for big display text only, Inter for UI, the radii, shadows, motion and the responsive and accessibility rules.

## Page skeleton (index.html, already written)

```html
<body>
  <div class="shell">
    <nav class="rail rail--left" aria-label="Sections">
      <span class="rail__logo" aria-hidden="true">SDE</span>
      <a class="rail__add" href="#shift" aria-label="Add a part-time shift">+</a>
    </nav>

    <main class="main">
      <header id="header" class="header"></header>
      <div id="banner" class="banner" hidden></div>

      <div class="grid">
        <section id="today" class="card hero" aria-label="Today"></section>
        <section id="progress" class="card panel-progress" aria-label="Progress"></section>
        <section id="week" class="card panel-week" aria-label="This week"></section>
        <section id="news" class="card panel-news" aria-label="Cyber news and AI trends"></section>
        <section id="deadlines" class="card panel-deadlines" aria-label="MSc deadlines"></section>
        <section id="shift" class="card panel-shift" aria-label="Add a part-time shift"></section>
      </div>
    </main>

    <aside class="rail rail--right" aria-label="Assistant">
      <span class="rail__assistant" title="Claude assistant (coming soon)" aria-hidden="true">✦</span>
    </aside>
  </div>
</body>
```

Layout notes:
- `.shell`: full-viewport rounded shell (`--shell`), CSS grid `72px 1fr 72px` (left rail, main, right rail) on ≥ 900px.
- `.rail`: vertical flex column of 44px icon buttons on `--rail`; `.rail__icon.is-active` sits in a red rounded square; `.rail__icon svg` is 22px, `fill: none; stroke: currentColor; stroke-width: 1.8`. `.rail__add` is a round red "+" at the bottom.
- `.grid` (main area): 12-column grid. `.hero` spans 8 columns, `.panel-progress` 4 (and 2 rows), `.panel-week` 8, `.panel-news` 8, `.panel-deadlines` 4, `.panel-shift` 4.
- `.hero` uses the hero gradient from the direction, min-height 280px, big Bebas `.hero__title` (clamp 40–72px).
- `.banner`: full-width red-tinted alert bar above the grid; `[hidden]` must stay hidden (`.banner[hidden]{display:none}`).
- Under 900px: one column; the left rail becomes a fixed bottom tab bar (row of icons), the right rail is hidden, main gets bottom padding for the bar.

## Class names the views produce (style all of them)

### header
`div.topbar` `div.greeting` `span.greeting__hello` `strong.greeting__name` `div.topbar__meta` `span.phase-pill` `span.countdown` `b.countdown__num` `span.streak-chip` 
### today
`p.hero__kicker` `vm.empty` `h2.hero__title` `p.hero__sub` `h2.hero__title` `p.hero__sub` `h2.hero__title` `p.hero__sub` `ul.task-list` `li.task` `label.task__label` `span.task__title` `span.task__meta` `span.task__state` 
### week
`div.section-head` `h2.section-title` `vm.empty` `p.week__empty` `div.week-scroller` `header.day__head` `span.day__name` `span.day__date` `span.day__badge` `ul.day__blocks` `span.block__time` `span.block__title` `span.block__tag` `'bonus'` 
### progress
`div.section-head` `h2.section-title` `div.stats` `div.ring` class: 'ring__svg' class: 'ring__track' class: 'ring__value' `div.ring__label` `b.ring__num` `span.ring__unit` `ul.badges` `li.badge` `b.badge__num` `span.badge__label` `ul.track-list` `li.track` `span.track__thumb` `span.track__name` `span.track__pct` `div.bar` `span.bar__fill` `div.dsa` `h3.subhead` `ul.dsa-cats` `li.dsa-cat` `span.dsa-cat__name` `span.dsa-cat__count` `h3.subhead` `ul.dsa-diff` 
### deadlines
`div.section-head` `h2.section-title` `p.empty` `ul.deadline-list` `span.deadline__module` `span.deadline__what` `span.deadline__due` `div.bar` `span.bar__fill` 
### news
`div.section-head` `h2.section-title` `div.news-grid` `article.news-card` `span.pill` `span.news-card__date` `h3.news-card__title` `p.news-card__org` `span.news-card__src` `p.empty` `div.section-head` `h2.section-title` `ul.trend-list` `li.trend` `span.trend__status` 
### shiftForm
`div.section-head` `h2.section-title` `form.shift-form` `label.field` `span.field__label` class: 'btn btn--primary' `p.shift-form__status` 
### banner
`span.banner__icon` `span.banner__text` 

Extra classes: `is-done` (dim + strike-through title), `is-saving` (pulse), `is-tuesday` (red glow ring), `is-today` (accent border), `is-bonus` (dashed outline), `is-soon` (`--warn`), `block--class`/`block--shift`/`block--break` (muted), `block--study` (accent), `block--none` (faint), `diff--easy`/`diff--medium`/`diff--hard` (green/amber/red pills), `source-dot--live` (`--ok`), `source-dot--mock` (`--muted`), `source-dot--offline` (`--warn`), `.btn`, `.btn--primary`, `.field`, `.field__label`, `.pill`, `.empty`, `.section-head`, `.section-title`, `.subhead`. `.ring__value` animates its `stroke-dashoffset` from the full circumference on load (the SVG is rotated -90deg so the ring starts at the top; stroke `--accent`, round line caps). `.bar` is a 6px rounded track (`--accent-soft`) with `.bar__fill` in an accent→accent-2 gradient. `.week-scroller` is a horizontal snap-scroller of `.day` cards (min-width 150px). `.track__thumb` is a 36px rounded square with a gradient. Inputs: dark (`--card-2`), 44px tall, rounded 12px, focus ring 2px `--accent-2`.

## Visual direction

# Dashboard visual direction — "SDE Prep 2027"

Reference: Ahad's screenshot of a dark, warm, game-launcher-style dashboard. We match its **feel and layout language**. We copy none of its content, imagery, game names or logos; all art here is our own (CSS gradients, inline SVG).

## Mood
Fluid, modern, cinematic. Dark and warm, like a game launcher at dusk. It should feel like a place you *want* to open every day, not like a spreadsheet.

## Colour tokens
| Token | Value | Use |
|---|---|---|
| `--bg` | `#1a0b0b` | page background (deep oxblood-black) |
| `--shell` | `#2a1212` | outer rounded shell |
| `--card` | `#341717` | cards |
| `--card-2` | `#3f1c1c` | raised/hover cards |
| `--rail` | `#221010` | left and right rails |
| `--accent` | `#e5383b` | primary red (progress, active icon, CTAs) |
| `--accent-2` | `#ff6b4a` | warm orange for gradients |
| `--accent-soft` | `rgba(229,56,59,.15)` | active backgrounds, rings track |
| `--text` | `#f5ecea` | primary text |
| `--muted` | `#b39a97` | secondary text |
| `--ok` | `#3ddc84` | "done" / online dot |
| `--warn` | `#ffb020` | MSc deadline soon |

Hero gradient: `radial-gradient(circle at 70% 30%, #ff6b4a 0%, #e5383b 25%, #5a1414 60%, #2a1212 100%)`, plus an inline-SVG skyline/horizon silhouette (city, Dublin-ish: Spire, Ha'penny bridge arc) in near-black at the bottom.

## Type
- Display: **"Bebas Neue"** (Google Fonts), for the hero title and big numbers only.
- UI: **"Inter"** 400/500/600.
- Greeting: "Good evening, **AHAD**". Muted greeting plus a bold uppercase name, time-of-day aware (Dublin time).

## Layout (desktop ≥ 1200px)
```
┌──────────────────────────────────────────────────────────────────┐
│ ▌rail │ Good evening, AHAD          [ search tasks ]   🔔  ⚙ │rail▐│
│  🏠  │ ┌──────────── HERO (Today) ───────────┐ ┌ Track ▸ ┐     │ AI  │
│  📅  │ │ PHASE 1 · FOUNDATIONS     251 days  │ │ DSA  42% │     │ 💬  │
│  🧩  │ │ TODAY'S FOCUS (Bebas, huge)         │ ├ SysDes ▸ ┤     │     │
│  🏗  │ │ 3 tasks · 2h 30m   [Start ▶]        │ ├ Cyber  ▸ ┤     │     │
│  🛡  │ └─────────────────────────────────────┘ └──────────┘     │     │
│  🤖  │ This Week  (horizontal card scroller)   Your Statistics │     │
│  🎓  │ [Mon][TUE★][Wed][Thu][Fri][Sat][Sun]    ( ring: 128h )   │     │
│      │ Cyber News / AI Trends (cards)          ◯92% ◯189 ◯7    │     │
│  ＋  │ MSc deadlines strip (progress bars)                      │     │
└──────────────────────────────────────────────────────────────────┘
```
- **Left rail:** icon nav (Home, Week, DSA, System Design, Cyber, AI assistant, MSc). The active icon sits in a red rounded square. A red "+" at the bottom adds a part-time shift.
- **Right rail:** the AI assistant launcher (Claude) plus small status dots (Sheet synced, streak).
- **Hero card:** the equivalent of the screenshot's featured game. It shows the phase badge (pill: "● Phase 1 · Foundations"), today's focus in Bebas, a one-line summary, the countdown to 22 Aug 2027, and a "Start" button.
- **Side list** (like the screenshot's game list): the 7 tracks as rows with a gradient thumbnail tile, the name, "% done", and a chevron.
- **This Week:** cards in a horizontal snap-scroller. Tuesday is highlighted with a red glow ring. Each day card shows its blocks (class/shift in muted, study in accent).
- **Your Statistics:** a big circular ring for total hours studied, then 3 round badges below it: DSA solved, streak days, and % of the plan done.
- **News cards:** image-less cards on a dark gradient with an attack-type pill and the source domain.
- **Download-bar analogue:** "Current task in progress" bar at the bottom, with a progress bar and pause/done buttons.

## Shape and motion
- Radii: shell 32px, cards 22px, pills 999px, icons 14px.
- Soft inner glow on cards: `box-shadow: inset 0 1px 0 rgba(255,255,255,.04), 0 20px 40px rgba(0,0,0,.35)`.
- Motion is fluid but restrained:
  - cards lift 2px on hover (150ms);
  - the ring animates from 0 on load (800ms ease-out);
  - list items stagger in (40ms steps);
  - everything is disabled under `prefers-reduced-motion`.
- Glassy header search: `backdrop-filter: blur(12px)` on a translucent shell colour.

## Responsive
- **Under 900px:** the rails collapse into a bottom tab bar, the hero goes full width, and Statistics drops below. The layout must work well on Ahad's phone.
- Tap targets are at least 44px.

## Accessibility
- Text contrast is at least 4.5:1 on cards (`--muted` on `--card` passes).
- Focus rings use 2px `--accent-2`.
- The status of every tick is announced (`aria-live="polite"`).
