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
