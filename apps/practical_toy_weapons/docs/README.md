# Practical toy weapons — docs

Long-form copy and the **tool matrix** live here so HTML pages stay interactive shells (`localStorage` sliders, saves).

**Launcher redirect:** [`home.html`](../home.html) immediately sends you to [`index.html`](../index.html). Stress-stack tools link there for the toolbar ← so back lands on the main launcher, not `focus.html`.

**SQLite backup:** [`ptw-sqlite.js`](../ptw-sqlite.js) (sql.js from CDN) copies PTW `localStorage` keys into a SQLite DB and stores the `.db` bytes in IndexedDB (`ptw_sqlite_v1`). Debounced after writes; primary UI still reads/writes `localStorage`. Requires network once for the wasm bundle unless cached.

| Doc | Purpose |
|-----|---------|
| [tools-matrix.md](./tools-matrix.md) | **Source of truth:** every tool → HTML, `localStorage` key, primary clusters, `.md` note |
| [psychological-map-semantics.md](./psychological-map-semantics.md) | Thematic clusters (verbatim prose from the old “Semantics” section) |
| [psychological-map.md](./psychological-map.md) | Map tool overview + links (tracking UI stays in `psychological-map.html`) |
| Per-tool `*.md` | Card blurb + links; Bond narrative: [bond.md](./bond.md) |

**Archive** (repo-wide, not under this folder): `miniapps/docs/` — e.g. `conversation-power-and-charisma.md`, `energy-fucks-and-toxicity.md`, `acknowledgment-and-the-present.md`, `focus-stress-social-leverage.md`, `psychological-weapons-and-miniapps-bootstrap.md`.
