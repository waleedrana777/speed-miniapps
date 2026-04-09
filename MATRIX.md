# Mini-App Matrix

All apps share: one Supabase project, one aesthetic, one component set.

## Convention

- **Table prefix**: First 4 letters of app name (e.g., `jour` for Journal)
- **Tables**: `{prefix}_items`, `{prefix}_meta` — that's it
- **Auth**: Supabase anonymous or magic link — one line
- **Deploy**: Single HTML file → any static host

## Categories

| Category | View        | Actions           | Data Shape                    |
|----------|-------------|-------------------|-------------------------------|
| notes    | list + edit | create, edit, del | `{ id, title, body, ts }`     |
| media    | grid + view | upload, view, del | `{ id, url, caption, ts }`    |
| social   | feed + post | post, react, del  | `{ id, author, body, ts }`    |
| map      | map + pin   | pin, view, del    | `{ id, lat, lng, body, ts }`  |

## Scaffolding

- **HTML shell (token saver)**: Do not hand-write boilerplate each time. From `miniapps/` root run:
  - `./scripts/bootstrap-html.sh <app-name>` — copies `templates/shell.html` → `apps/<app-name>/index.html` (toolbar + `_base` link + empty IIFE).
  - `./scripts/bootstrap-html.sh <app-name> supabase` — `templates/shell-supabase.html` + `items('PREFIX')` stub (`PREFIX` = first four letters of folder name). Refuses overwrite if `index.html` exists.
  - After bootstrap, **only edit body + script** — the shell file is the stable contract.
- **Launcher**: `apps/hub/index.html` — single-page index of all tools + word pool (filter, `/` `j` `k` Enter). Add entries in the embedded `TOOLS` array when you ship a new app.
- **Practical toy weapons**: `apps/practical_toy_weapons/` — `index.html` lists tools (Brave first); each page uses a short `localStorage` key (see cards / `apps/practical_toy_weapons/docs/tools-matrix.md`). Prose + cluster semantics: `apps/practical_toy_weapons/docs/` (`README.md`, `tools-matrix.md`, `psychological-map-semantics.md`, per-tool `*.md`). Stress stack: `liability.html` … `reality.html` (9 pages) + `focus.html` meter; toolbar ← on those pages uses `home.html` (redirect to `index.html`), not `focus.html`; `ptw-sqlite.js` mirrors tool `localStorage` into SQLite persisted in IndexedDB (debounced, not real-time); `ptw-theme.js` / `ptw-theme.css` add a fixed Dark/Light toggle (`localStorage` key `ptw_theme`); bond, conversation, boundaries, present, listening, scales, arsenal; `shared.css`. **Hub** exposes one row for PTW (launcher); individual HTML tools are not duplicated as top-level hub apps.
- **Default**: Single HTML file (vanilla JS)
- **When needed**: Scaffold a Vite React app (`npm create vite@latest . -- --template react`). Do this when the app needs React, D3, or complex state. Separate files reduce token cost on reads/edits.
- `npm run dev` to run locally. `npm run build` for static deploy.

### UI acceleration (optional — shadcn)

When you want **fast forms, sliders, dialogs** without hand-rolling CSS, use **shadcn/ui** on Vite (Radix primitives, copy-paste components — no mystery dependency blob).

**One command** from `miniapps/` root:

```bash
chmod +x scripts/new-shadcn-app.sh   # once
./scripts/new-shadcn-app.sh <app-name>
```

This runs `npx shadcn@latest init` with **non-interactive** flags: template `vite`, library `radix`, preset `nova` (Lucide + Geist), Tailwind v4 via `@tailwindcss/vite`. It drops the nested `.git` so the app stays inside this repo.

**Add only components you touch** (keeps bundle and mental load small):

```bash
cd apps/<app-name>
npx shadcn add slider button card input label dialog sheet
```

Wire Supabase by copying `../../_base/supa.js` into `src/` and importing like any other app.

**Even lighter** (no React): keep vanilla `+ _base/style.css`; for “only Tailwind utilities” you can add Tailwind to a tiny Vite app without shadcn — but for interactive controls, shadcn + the script above is usually faster than custom CSS.

**Aesthetic**: shadcn defaults won’t match the mono minimal matrix below. Override in `src/index.css` (e.g. force monospace, `#5856D6` accent, strip radii) or treat shadcn as a **keyboard/forms layer** and keep layout brutalist.

## Aesthetic (non-negotiable)

- Font: SF Mono, 20px base
- Colors: `#000` on `#fff`. One accent: `#5856D6`
- Spacing scale: 8, 16, 24, 32, 48px
- Text hierarchy: 32 (h1), 24 (h2), 20 (body), 14 (meta)
- No borders. No shadows. No gradients. No rounded corners.
- White space IS the design

## Components (total: 5)

1. `btn` — text button, accent color
2. `input` — text input, bottom border only
3. `card` — padding + spacing container
4. `list` — vertical stack
5. `modal` — full-screen overlay with content

That's it. Nothing else exists.
