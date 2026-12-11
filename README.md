# Career Prep: SDE Prep 2027

Ahad's 36-week SDE interview prep system (14 Dec 2026 → 22 Aug 2027).

- **Google Sheet (source of truth):** see `config/sheet.json`
- **Design:** `docs/specs/2026-12-11-sde-prep-system-design.md`
- **Build plan:** `docs/superpowers/plans/2026-12-11-sde-prep-system.md`
- **Dashboard look:** `tasks/ui-direction.md`

## Status
- [x] Task 2: schema and seed content (`src/schema.js`, `seed/*.csv`; regenerate with `python tools/build_seed.py`)
- [x] Task 3: Google Sheet created and filled
- [x] Task 1: repo scaffold and Gemma helper (`tools/gemma.mjs`)
- [ ] Tasks 4–7, 12: run in Claude Code on this laptop (Gemma 4 via Ollama)
- [ ] Tasks 8–11: publish the dashboard, replan skill, Project files, Sunday scheduled task

## Gemma (local code helper)
- `GEMMA_MODEL=gemma4:latest` (Gemma 4 7.5B, Q4_K_M, 6.6 GB; the largest that runs on the RTX 4050 6 GB). The CLI reads `process.env.GEMMA_MODEL` and defaults to this tag.
- `node tools/gemma.mjs --task tasks/<id>.md --out <file> [--model <tag>]` (needs Ollama running on `localhost:11434`).

## Run tests
`npm test` (Node ≥ 20)
