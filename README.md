# Career Prep: SDE Prep 2027

Ahad's 36-week SDE interview prep system (14 Dec 2026 → 22 Aug 2027).

- **Google Sheet (source of truth):** see `config/sheet.json`
- **Design:** `docs/specs/2026-12-11-sde-prep-system-design.md`
- **Build plan:** `docs/superpowers/plans/2026-12-11-sde-prep-system.md`
- **Dashboard look:** `tasks/ui-direction.md`

## Status
- [x] Task 2: schema and seed content (`src/schema.js`, `seed/*.csv`; regenerate with `python tools/build_seed.py`)
- [x] Task 3: Google Sheet created and filled
- [ ] Task 1 and Tasks 4–7, 12: run in Claude Code on this laptop (Gemma 4 via Ollama)
- [ ] Tasks 8–11: publish the dashboard, replan skill, Project files, Sunday scheduled task

## Run tests
`npm test` (Node ≥ 20)
